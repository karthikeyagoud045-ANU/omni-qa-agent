"""Tests for Phase 3: Agent-Guardrail Integration (Human-in-the-Loop Approval Workflow)."""
import pytest
import asyncio
from unittest.mock import AsyncMock, MagicMock, patch
from guardrail import GuardrailEngine, ActionProposal, GuardrailDecision
from agent import run_mission


class TestAgentGuardrailIntegration:
    """Test integration of guardrail engine with agent loop."""

    @pytest.mark.asyncio
    async def test_guardrail_allows_safe_action(self):
        """Safe actions should pass through without approval."""
        guardian = GuardrailEngine(dev_mode=False)
        proposal = ActionProposal(action="click", target_id=1, url="https://example.com")

        result = guardian.evaluate(proposal, "https://example.com")

        assert result.decision == GuardrailDecision.ALLOW
        assert result.reason == "Action approved by guardrail policy"

    @pytest.mark.asyncio
    async def test_guardrail_blocks_destructive_action(self):
        """Destructive actions should require approval."""
        guardian = GuardrailEngine(dev_mode=False)
        proposal = ActionProposal(
            action="click",
            target_id=1,
            value="Delete All Records",
            url="https://example.com"
        )

        result = guardian.evaluate(proposal, "https://example.com")

        assert result.decision == GuardrailDecision.REQUIRE_APPROVAL
        assert result.requires_approval == True
        assert "delete" in result.reason.lower() or "destructive" in result.reason.lower()

    @pytest.mark.asyncio
    async def test_guardrail_approval_workflow(self):
        """Test full approval workflow: create, approve, verify one-time use."""
        guardian = GuardrailEngine(dev_mode=False)
        proposal = ActionProposal(
            action="click",
            target_id=1,
            value="Transfer Funds",
            url="https://example.com"
        )

        # Evaluate triggers approval
        result = guardian.evaluate(proposal, "https://example.com")
        assert result.decision == GuardrailDecision.REQUIRE_APPROVAL

        # Create approval request
        approval_id = guardian.create_approval_request(proposal, "test-mission")
        assert approval_id in guardian._approval_store

        # Approve
        approved = guardian.approve(approval_id)
        assert approved == True

        # First is_approved call returns True (action is approved, can execute)
        approved_once = guardian.is_approved(proposal, "test-mission")
        assert approved_once == True

        # Second is_approved call returns False (one-time use - already "executed")
        approved_again = guardian.is_approved(proposal, "test-mission")
        assert approved_again == False

    @pytest.mark.asyncio
    async def test_guardrail_reject_workflow(self):
        """Test rejection workflow."""
        guardian = GuardrailEngine(dev_mode=False)
        proposal = ActionProposal(
            action="click",
            target_id=1,
            value="Delete All Records",
            url="https://example.com"
        )

        # Create approval request
        approval_id = guardian.create_approval_request(proposal, "test-mission")

        # Reject
        rejected = guardian.reject(approval_id)
        assert rejected == True

        # Verify approval is gone
        pending = guardian.get_pending_approvals()
        pending_ids = [a["id"] for a in pending]
        assert approval_id not in pending_ids

    @pytest.mark.asyncio
    async def test_proposal_hash_stability(self):
        """Proposal hashing should be deterministic."""
        proposal1 = ActionProposal(action="click", target_id=1, value="test", url="https://example.com")
        proposal2 = ActionProposal(action="click", target_id=1, value="test", url="https://example.com")

        assert proposal1.to_hash() == proposal2.to_hash()

    @pytest.mark.asyncio
    async def test_proposal_hash_uniqueness(self):
        """Different proposals should have different hashes."""
        proposal1 = ActionProposal(action="click", target_id=1, value="test1", url="https://example.com")
        proposal2 = ActionProposal(action="click", target_id=2, value="test2", url="https://example.com")

        assert proposal1.to_hash() != proposal2.to_hash()


class TestApprovalTimeout:
    """Test approval timeout behavior."""

    @pytest.mark.asyncio
    async def test_approval_expires_after_timeout(self):
        """Expired approvals should not be approvable."""
        guardian = GuardrailEngine(dev_mode=False)
        proposal = ActionProposal(action="click", target_id=1, url="https://example.com")

        approval_id = guardian.create_approval_request(proposal, "test-mission")

        # Manually expire the approval
        guardian._approval_store[approval_id]["expires_at"] = 0

        # Try to approve expired
        approved = guardian.approve(approval_id)
        assert approved == False

    @pytest.mark.asyncio
    async def test_cleanup_expired_removes_expired(self):
        """Cleanup should mark expired approvals."""
        guardian = GuardrailEngine(dev_mode=False)
        proposal = ActionProposal(action="click", target_id=1, url="https://example.com")

        approval_id = guardian.create_approval_request(proposal, "test-mission")

        # Expire it
        guardian._approval_store[approval_id]["expires_at"] = 0

        # Cleanup
        cleaned = guardian.cleanup_expired()
        assert cleaned >= 1

        # Check status changed
        assert guardian._approval_store[approval_id]["status"] == "EXPIRED"


class TestDevModeIntegration:
    """Test dev mode integration for local testing."""

    @pytest.mark.asyncio
    async def test_dev_mode_allows_localhost(self):
        """In dev mode, localhost URLs should be allowed for navigation."""
        guardian = GuardrailEngine(dev_mode=True)
        proposal = ActionProposal(
            action="navigate",
            value="http://localhost:3000",
            url="https://example.com"
        )

        result = guardian.evaluate(proposal, "https://example.com")
        # Navigation to localhost in dev mode should be allowed
        assert result.decision == GuardrailDecision.ALLOW

    @pytest.mark.asyncio
    async def test_non_dev_mode_blocks_localhost(self):
        """In non-dev mode, localhost navigation should be blocked."""
        guardian = GuardrailEngine(dev_mode=False)
        proposal = ActionProposal(
            action="navigate",
            value="http://localhost:3000/private",
            url="https://example.com"
        )

        result = guardian.evaluate(proposal, "https://example.com")
        # Should block private IP access
        assert result.decision == GuardrailDecision.BLOCK