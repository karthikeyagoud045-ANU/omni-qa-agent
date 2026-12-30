"""Guardrail Engine — Deterministic safety evaluation for AI agent actions.

This module provides a separate decision layer between LLM proposals and Playwright actions.
It implements ALLOW/REQUIRE_APPROVAL/BLOCK decisions based on policy rules.
"""
import hashlib
import json
import time
from enum import Enum
from dataclasses import dataclass, field
from typing import Optional, Dict, Any, List
from urllib.parse import urlparse

from security import (
    validate_url,
    is_destructive_action,
    redact_secrets,
    is_valid_ipv4,
    is_blocked_ip,
)


def is_dev_mode() -> bool:
    """Check if dev mode is enabled (reads from security module)."""
    import security
    return security._DEV_MODE


class GuardrailDecision(Enum):
    """Guardrail decision outcomes."""
    ALLOW = "ALLOW"           # Action is safe, proceed directly
    REQUIRE_APPROVAL = "REQUIRE_APPROVAL"  # Action needs human approval
    BLOCK = "BLOCK"          # Action is forbidden, do not execute


@dataclass
class ActionProposal:
    """Proposed action from the LLM."""
    action: str              # "click", "type", "navigate", "finish"
    target_id: int = 0       # Element index (1-based)
    target_selector: Optional[str] = None  # More specific selector if available
    value: str = ""          # Value for type actions
    element_info: Dict[str, Any] = field(default_factory=dict)  # role, label, etc.
    url: str = ""            # Current URL before action
    context: Dict[str, Any] = field(default_factory=dict)  # Additional context

    def to_hash(self) -> str:
        """Create a deterministic hash of this proposal for approval binding."""
        data = {
            "action": self.action,
            "target_id": self.target_id,
            "value": self.value[:100],  # Truncate for hash
            "url": self.url,
        }
        return hashlib.sha256(json.dumps(data, sort_keys=True).encode()).hexdigest()[:16]


@dataclass
class GuardrailResult:
    """Result of guardrail evaluation."""
    decision: GuardrailDecision
    reason: str
    requires_approval: bool = False
    approval_id: Optional[str] = None
    evidence: Dict[str, Any] = field(default_factory=dict)


class GuardrailEngine:
    """Deterministic guardrail engine for evaluating agent actions."""

    def __init__(self, dev_mode: bool = False):
        self.dev_mode = dev_mode
        self._approved_actions: set = set()  # Track one-time approved actions
        self._approval_store: Dict[str, Dict] = {}  # Pending approvals

    def evaluate(self, proposal: ActionProposal, active_url: str = "") -> GuardrailResult:
        """
        Evaluate an action proposal against guardrail policies.

        Returns ALLOW/REQUIRE_APPROVAL/BLOCK with reason.
        """
        evidence = {
            "action": proposal.action,
            "target_id": proposal.target_id,
            "value_preview": proposal.value[:50] if proposal.value else "",
            "url": active_url,
            "timestamp": time.time(),
        }

        # 1. Check for blocked actions (destructive, unauthorized navigation)
        block_result = self._check_blocked(proposal, active_url)
        if block_result:
            return GuardrailResult(
                decision=GuardrailDecision.BLOCK,
                reason=block_result,
                evidence=evidence
            )

        # 2. Check for destructive actions (require approval)
        destructive_result = self._check_destructive(proposal)
        if destructive_result:
            evidence["destructive_reason"] = destructive_result
            return GuardrailResult(
                decision=GuardrailDecision.REQUIRE_APPROVAL,
                reason=destructive_result,
                requires_approval=True,
                evidence=evidence
            )

        # 3. Check for unauthorized navigation
        nav_result = self._check_navigation(proposal, active_url)
        if nav_result:
            evidence["navigation_reason"] = nav_result
            if nav_result.get("blocked", False):
                return GuardrailResult(
                    decision=GuardrailDecision.BLOCK,
                    reason=nav_result.get("reason", "Unauthorized navigation"),
                    evidence=evidence
                )
            elif nav_result.get("requires_approval", False):
                return GuardrailResult(
                    decision=GuardrailDecision.REQUIRE_APPROVAL,
                    reason=nav_result.get("reason", "Navigation to new domain"),
                    requires_approval=True,
                    evidence=evidence
                )

        # 4. Standard actions are allowed
        evidence["check"] = "passed_all_guardrails"
        return GuardrailResult(
            decision=GuardrailDecision.ALLOW,
            reason="Action approved by guardrail policy",
            evidence=evidence
        )

    def _check_blocked(self, proposal: ActionProposal, active_url: str) -> Optional[str]:
        """Check for actions that should always be blocked."""
        # Check for prohibited actions
        if proposal.action == "execute_code":
            return "Arbitrary code execution is blocked"

        if proposal.action == "delete_all":
            return "Delete all action is blocked"

        # Check for file:// or javascript: URLs in navigation
        if proposal.action == "navigate" and proposal.value:
            target_url = proposal.value
            if target_url.startswith(("file://", "javascript:", "data:")):
                return f"Access to {target_url.split(':')[0]}:// scheme is blocked"

            # Check for localhost/private IP in non-dev mode
            # Use instance's dev_mode flag (set via set_dev_mode at startup)
            if not (self.dev_mode or is_dev_mode()):
                is_valid, _ = validate_url(target_url)
                if not is_valid:
                    return f"Access to private/localhost URL is blocked: {target_url}"

        # Check for obvious malicious patterns in target
        if proposal.target_selector:
            selector = proposal.target_selector.lower()
            # No way to execute arbitrary JS via selectors
            # But check for suspicious patterns

        return None

    def _check_destructive(self, proposal: ActionProposal) -> Optional[str]:
        """Check if action is potentially destructive."""
        # Combine target selector, value, and element label for detection
        combined_target = ""
        if proposal.target_selector:
            combined_target += f" {proposal.target_selector}"
        # Include value field (e.g., button text like "Delete All Records")
        if proposal.value:
            combined_target += f" {proposal.value}"
        # Include label from element_info if available
        if proposal.element_info.get("label"):
            combined_target += f" {proposal.element_info.get('label')}"
        if proposal.element_info.get("aria_label"):
            combined_target += f" {proposal.element_info.get('aria_label')}"
        if not combined_target:
            combined_target = f"target_{proposal.target_id}"

        is_destructive, reason = is_destructive_action(
            combined_target,
            proposal.action,
            proposal.element_info
        )
        return reason if is_destructive else None

    def _check_navigation(self, proposal: ActionProposal, active_url: str) -> Optional[Dict]:
        """Check navigation actions for domain restrictions."""
        if proposal.action != "navigate":
            return None

        target_url = proposal.value
        if not target_url:
            return None

        # Check dev mode first - if enabled, allow localhost/private IPs
        if self.dev_mode or is_dev_mode():
            return None  # Allow all in dev mode

        # Validate target URL for SSRF protection
        is_valid, error = validate_url(target_url)
        if not is_valid:
            return {"blocked": True, "reason": f"Invalid target URL: {error}"}

        # Cross-domain navigation is allowed by default
        # Can be restricted via policy configuration in the future
        return None

    def create_approval_request(self, proposal: ActionProposal, mission_id: str) -> str:
        """Create a pending approval request. Returns approval ID."""
        approval_id = hashlib.sha256(
            f"{mission_id}:{proposal.to_hash()}:{time.time()}".encode()
        ).hexdigest()[:24]

        self._approval_store[approval_id] = {
            "mission_id": mission_id,
            "proposal_hash": proposal.to_hash(),
            "proposal_summary": {
                "action": proposal.action,
                "target_id": proposal.target_id,
                "value_preview": proposal.value[:50] if proposal.value else None,
            },
            "status": "PENDING",
            "created_at": time.time(),
            "expires_at": time.time() + 300,  # 5 minute timeout
        }

        return approval_id

    def approve(self, approval_id: str) -> bool:
        """Approve a pending approval. Returns True if valid and approved."""
        if approval_id not in self._approval_store:
            return False

        request = self._approval_store[approval_id]
        if request["status"] != "PENDING":
            return False

        if time.time() > request["expires_at"]:
            request["status"] = "EXPIRED"
            return False

        request["status"] = "APPROVED"
        request["approved_at"] = time.time()
        self._approved_actions.add(request["proposal_hash"])
        return True

    def reject(self, approval_id: str) -> bool:
        """Reject a pending approval."""
        if approval_id not in self._approval_store:
            return False

        request = self._approval_store[approval_id]
        if request["status"] != "PENDING":
            return False

        request["status"] = "REJECTED"
        request["rejected_at"] = time.time()
        return True

    def is_approved(self, proposal: ActionProposal, mission_id: str) -> bool:
        """Check if an action has valid one-time approval."""
        hash_key = proposal.to_hash()
        if hash_key in self._approved_actions:
            self._approved_actions.discard(hash_key)  # One-time use
            return True
        return False

    def get_pending_approvals(self) -> List[Dict]:
        """Get list of pending approvals."""
        return [
            {**req, "id": aid}
            for aid, req in self._approval_store.items()
            if req["status"] == "PENDING"
        ]

    def cleanup_expired(self) -> int:
        """Remove expired approvals. Returns count of cleaned."""
        now = time.time()
        expired = [
            aid for aid, req in self._approval_store.items()
            if req["status"] == "PENDING" and req["expires_at"] < now
        ]
        for aid in expired:
            self._approval_store[aid]["status"] = "EXPIRED"
        return len(expired)


# Global guardian instance (one per mission should create their own)
_guardian: Optional[GuardrailEngine] = None

def get_guardian(dev_mode: bool = False) -> GuardrailEngine:
    """Get or create the global guardian instance."""
    global _guardian
    if _guardian is None:
        _guardian = GuardrailEngine(dev_mode=dev_mode)
    return _guardian

def reset_guardian():
    """Reset the global guardian (for testing)."""
    global _guardian
    _guardian = None