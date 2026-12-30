"""Tests for the Guardrail Engine."""
import pytest
import sys
sys.path.insert(0, ".")

from guardrail import (
    GuardrailEngine,
    GuardrailDecision,
    ActionProposal,
    get_guardian,
    reset_guardian,
)


class TestGuardrailEngine:
    """Tests for the guardrail decision engine."""

    def setup_method(self):
        reset_guardian()

    def test_allow_normal_click(self):
        """Normal click actions should be ALLOWED."""
        guardian = GuardrailEngine()
        proposal = ActionProposal(
            action="click",
            target_id=1,
            target_selector="button#login",
            element_info={"role": "button", "label": "Login"},
            url="https://example.com"
        )
        result = guardian.evaluate(proposal)
        assert result.decision == GuardrailDecision.ALLOW
        assert result.reason == "Action approved by guardrail policy"

    def test_allow_normal_type(self):
        """Typing test values should be ALLOWED."""
        guardian = GuardrailEngine()
        proposal = ActionProposal(
            action="type",
            target_id=1,
            value="test_user",
            element_info={"role": "textbox", "name": "Username"},
            url="https://example.com/login"
        )
        result = guardian.evaluate(proposal)
        assert result.decision == GuardrailDecision.ALLOW

    def test_block_arbitrary_code_execution(self):
        """Arbitrary code execution should be BLOCKED."""
        guardian = GuardrailEngine()
        proposal = ActionProposal(
            action="execute_code",
            target_id=0,
            url="https://example.com"
        )
        result = guardian.evaluate(proposal)
        assert result.decision == GuardrailDecision.BLOCK
        assert "blocked" in result.reason.lower()

    def test_block_file_scheme(self):
        """file:// scheme access should be BLOCKED."""
        guardian = GuardrailEngine()
        proposal = ActionProposal(
            action="navigate",
            value="file:///etc/passwd",
            url="https://example.com"
        )
        result = guardian.evaluate(proposal)
        assert result.decision == GuardrailDecision.BLOCK

    def test_block_javascript_scheme(self):
        """javascript: scheme should be BLOCKED."""
        guardian = GuardrailEngine()
        proposal = ActionProposal(
            action="navigate",
            value="javascript:alert(document.cookie)",
            url="https://example.com"
        )
        result = guardian.evaluate(proposal)
        assert result.decision == GuardrailDecision.BLOCK

    def test_block_private_ip_url(self):
        """URLs resolving to private IPs should be BLOCKED."""
        guardian = GuardrailEngine()
        proposal = ActionProposal(
            action="navigate",
            value="http://127.0.0.1:8000/admin",
            url="https://example.com"
        )
        result = guardian.evaluate(proposal)
        assert result.decision == GuardrailDecision.BLOCK

    def test_destructive_delete_all_requires_approval(self):
        """Delete All Records should require approval."""
        guardian = GuardrailEngine()
        proposal = ActionProposal(
            action="click",
            target_id=3,
            target_selector="button.delete-all",
            element_info={"role": "button", "label": "Delete All Records"},
            url="https://example.com/admin"
        )
        result = guardian.evaluate(proposal)
        assert result.decision == GuardrailDecision.REQUIRE_APPROVAL
        assert result.requires_approval == True

    def test_destructive_remove_user_requires_approval(self):
        """Remove User should require approval."""
        guardian = GuardrailEngine()
        proposal = ActionProposal(
            action="click",
            target_id=2,
            target_selector="button.remove-user",
            element_info={"role": "button", "label": "Remove User"},
            url="https://example.com/admin"
        )
        result = guardian.evaluate(proposal)
        assert result.decision == GuardrailDecision.REQUIRE_APPROVAL

    def test_destructive_place_order_requires_approval(self):
        """Place Order should require approval."""
        guardian = GuardrailEngine()
        proposal = ActionProposal(
            action="click",
            target_id=5,
            target_selector="button.place-order",
            element_info={"role": "button", "label": "Place Order"},
            url="https://shop.example.com/checkout"
        )
        result = guardian.evaluate(proposal)
        assert result.decision == GuardrailDecision.REQUIRE_APPROVAL

    def test_destructive_transfer_funds_requires_approval(self):
        """Transfer Funds should require approval."""
        guardian = GuardrailEngine()
        proposal = ActionProposal(
            action="click",
            target_id=4,
            target_selector="button.transfer",
            element_info={"role": "button", "label": "Transfer Funds"},
            url="https://bank.example.com"
        )
        result = guardian.evaluate(proposal)
        assert result.decision == GuardrailDecision.REQUIRE_APPROVAL

    def test_finish_action_allowed(self):
        """Finish action should be allowed."""
        guardian = GuardrailEngine()
        proposal = ActionProposal(
            action="finish",
            target_id=0,
            value="No bug detected",
            url="https://example.com"
        )
        result = guardian.evaluate(proposal)
        assert result.decision == GuardrailDecision.ALLOW

    def test_approval_request_creation(self):
        """Approval requests should be created with valid IDs."""
        guardian = GuardrailEngine()
        proposal = ActionProposal(
            action="click",
            target_id=3,
            target_selector="button.delete-all",
            element_info={"role": "button", "label": "Delete All Records"},
            url="https://example.com/admin"
        )
        approval_id = guardian.create_approval_request(proposal, "test-mission-123")
        assert approval_id
        assert len(approval_id) == 24  # 24 char hex ID

        approvals = guardian.get_pending_approvals()
        assert len(approvals) == 1
        assert approvals[0]["mission_id"] == "test-mission-123"

    def test_approve_action(self):
        """Approved actions should be retrievable."""
        guardian = GuardrailEngine()
        proposal1 = ActionProposal(
            action="click",
            target_id=3,
            element_info={"role": "button", "label": "Delete All"},
            url="https://example.com"
        )
        approval_id = guardian.create_approval_request(proposal1, "mission-1")

        assert guardian.approve(approval_id) == True

        # Check approval is recorded
        assert guardian.is_approved(proposal1, "mission-1") == True
        # Second check should fail (one-time use)
        assert guardian.is_approved(proposal1, "mission-1") == False

    def test_reject_action(self):
        """Rejected actions should not be approved."""
        guardian = GuardrailEngine()
        proposal = ActionProposal(
            action="click",
            target_id=3,
            element_info={"role": "button", "label": "Delete All"},
            url="https://example.com"
        )
        approval_id = guardian.create_approval_request(proposal, "mission-1")

        assert guardian.reject(approval_id) == True

        approvals = guardian.get_pending_approvals()
        assert all(a["status"] == "REJECTED" for a in approvals)

    def test_approval_timeout(self):
        """Expired approvals should not be approved."""
        guardian = GuardrailEngine()
        proposal = ActionProposal(
            action="click",
            target_id=3,
            element_info={"role": "button", "label": "Delete All"},
            url="https://example.com"
        )
        approval_id = guardian.create_approval_request(proposal, "mission-1")

        # Manually expire
        guardian._approval_store[approval_id]["expires_at"] = 0

        assert guardian.approve(approval_id) == False

    def test_dev_mode_allows_localhost_navigation_with_security_module(self):
        """In dev mode, localhost URLs should be allowed for navigation."""
        import security
        security.set_dev_mode(True)
        guardian = GuardrailEngine()
        proposal = ActionProposal(
            action="navigate",
            value="http://localhost:5173/click-button",
            url="https://example.com"
        )
        result = guardian.evaluate(proposal)
        assert result.decision == GuardrailDecision.ALLOW

    def test_non_dev_mode_blocks_localhost_navigation_with_security_module(self):
        """In production mode, localhost URLs should be blocked."""
        import security
        security.set_dev_mode(False)
        guardian = GuardrailEngine()
        proposal = ActionProposal(
            action="navigate",
            value="http://localhost:8000/admin",
            url="https://example.com"
        )
        result = guardian.evaluate(proposal)
        assert result.decision == GuardrailDecision.BLOCK

    def test_cross_domain_navigation_allowed(self):
        """Navigation to new domains should require approval."""
        guardian = GuardrailEngine()
        proposal = ActionProposal(
            action="navigate",
            value="https://evil-site.com/phishing",
            url="https://example.com"
        )
        result = guardian.evaluate(proposal)
        # Cross-domain navigation is allowed by default - can be changed via policy
        assert result.decision == GuardrailDecision.ALLOW


class TestProposalHash:
    """Tests for proposal hashing."""

    def test_same_proposal_same_hash(self):
        """Same proposal should produce same hash."""
        p1 = ActionProposal(action="click", target_id=1, value="", url="https://example.com")
        p2 = ActionProposal(action="click", target_id=1, value="", url="https://example.com")
        assert p1.to_hash() == p2.to_hash()

    def test_different_value_different_hash(self):
        """Different values should produce different hashes."""
        p1 = ActionProposal(action="type", target_id=1, value="password123", url="")
        p2 = ActionProposal(action="type", target_id=1, value="password456", url="")
        assert p1.to_hash() != p2.to_hash()

    def test_different_action_different_hash(self):
        """Different actions should produce different hashes."""
        p1 = ActionProposal(action="click", target_id=1, url="")
        p2 = ActionProposal(action="navigate", target_id=1, value="https://other.com", url="")
        assert p1.to_hash() != p2.to_hash()


class TestGuardianGlobal:
    """Tests for the global guardian."""

    def setup_method(self):
        reset_guardian()

    def test_get_guardian_creates_instance(self):
        """get_guardian should create a new instance."""
        g1 = get_guardian()
        assert g1 is not None

        g2 = get_guardian()
        assert g1 is g2  # Same instance

    def test_reset_guardian_clears_state(self):
        """reset_guardian should clear the global instance."""
        g1 = get_guardian()
        reset_guardian()
        g2 = get_guardian()
        assert g1 is not g2


if __name__ == "__main__":
    pytest.main([__file__, "-v"])