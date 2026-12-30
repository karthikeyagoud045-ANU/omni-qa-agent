"""Security tests for URL validation and guardrail functions."""
import pytest
import sys
sys.path.insert(0, ".")

from security import (
    validate_url,
    is_blocked_ip,
    is_valid_ipv4,
    is_destructive_action,
    redact_secrets,
    sanitize_for_display,
    set_dev_mode,
)


class TestURLValidation:
    """Tests for SSRF protection and URL validation."""

    def test_valid_public_url(self):
        """Public URLs should be accepted."""
        valid, err = validate_url("https://example.com")
        assert valid == True, f"Expected valid, got error: {err}"
        assert err == ""

    def test_valid_https_url(self):
        """HTTPS URLs should be accepted."""
        valid, err = validate_url("https://www.google.com/search?q=test")
        assert valid == True, f"Expected valid, got error: {err}"

    def test_http_allowed(self):
        """HTTP scheme should be allowed for now (same as original behavior)."""
        valid, err = validate_url("http://example.com")
        assert valid == True, f"Expected valid, got error: {err}"

    def test_no_scheme(self):
        """URLs without scheme should be rejected."""
        valid, err = validate_url("example.com")
        assert valid == False
        assert "http" in err.lower() or "scheme" in err.lower()

    def test_javascript_scheme_blocked(self):
        """javascript: URLs should be blocked."""
        valid, err = validate_url("javascript:alert(1)")
        assert valid == False
        assert "scheme" in err.lower() or "not allowed" in err.lower()

    def test_data_scheme_blocked(self):
        """data: URLs should be blocked."""
        valid, err = validate_url("data:text/html,<script>alert(1)</script>")
        assert valid == False

    def test_file_scheme_blocked(self):
        """file:// URLs should be blocked."""
        valid, err = validate_url("file:///etc/passwd")
        assert valid == False

    def test_localhost_blocked(self):
        """Loopback localhost should be blocked."""
        valid, err = validate_url("http://localhost:8000/admin")
        assert valid == False
        assert "localhost" in err.lower() or "blocked" in err.lower()

    def test_127_0_0_1_blocked(self):
        """Loopback IP should be blocked."""
        valid, err = validate_url("http://127.0.0.1:8080/internal")
        assert valid == False
        assert "127" in err.lower() or "blocked" in err.lower()

    def test_10_x_x_x_blocked(self):
        """Private Class A range should be blocked."""
        valid, err = validate_url("http://10.0.0.1/admin")
        assert valid == False
        assert "private" in err.lower() or "blocked" in err.lower() or "10" in err.lower()

    def test_192_168_x_x_blocked(self):
        """Private Class C range should be blocked."""
        valid, err = validate_url("http://192.168.1.1/internal")
        assert valid == False
        assert "private" in err.lower() or "blocked" in err.lower() or "192" in err.lower()

    def test_172_16_x_x_blocked(self):
        """Private Class B range should be blocked."""
        valid, err = validate_url("http://172.16.0.1/admin")
        assert valid == False
        assert "private" in err.lower() or "blocked" in err.lower() or "172" in err.lower()

    def test_169_254_x_x_blocked(self):
        """Link-local range should be blocked."""
        valid, err = validate_url("http://169.254.1.1/service")
        assert valid == False
        assert "blocked" in err.lower() or "link-local" in err.lower()

    def test_multicast_blocked(self):
        """Multicast addresses should be blocked."""
        valid, err = validate_url("http://224.0.0.1/mcast")
        assert valid == False

    def test_localhost_allowed_in_dev_mode(self):
        """Localhost should be allowed in development mode."""
        set_dev_mode(True)
        valid, err = validate_url("http://localhost:5173")
        assert valid == True, f"Expected valid in dev mode, got error: {err}"
        set_dev_mode(False)

    def test_127_allowed_in_dev_mode(self):
        """127.0.0.1 should be allowed in development mode."""
        set_dev_mode(True)
        valid, err = validate_url("http://127.0.0.1:8000")
        assert valid == True, f"Expected valid in dev mode, got error: {err}"
        set_dev_mode(False)

    def test_empty_url(self):
        """Empty URL should be rejected."""
        valid, err = validate_url("")
        assert valid == False
        assert "required" in err.lower() or "invalid" in err.lower()

    def test_none_url(self):
        """None URL should be rejected."""
        valid, err = validate_url(None)
        assert valid == False

    def test_destructive_action_url(self):
        """URL with destructive action in path should still be valid if not private IP."""
        # Note: URL validity is separate from action validation
        # This tests that we can navigate to a URL first
        valid, err = validate_url("https://example.com/delete-account")
        # This URL is valid - the destructive check happens on the action, not the URL
        # But if it's a local URL with destructive path, IP validation blocks it first
        assert valid == True

    def test_ip_address_directly(self):
        """Direct IP addresses should be validated too."""
        # Public IP via HTTP should be allowed (same as original behavior)
        valid, err = validate_url("http://8.8.8.8")
        assert valid == True, f"Expected valid, got error: {err}"

        valid, err = validate_url("https://8.8.8.8")
        assert valid == True  # Public IP via HTTPS is allowed


class TestIsBlockedIP:
    """Tests for IP address blocking logic."""

    def test_loopback_blocked(self):
        assert is_blocked_ip("127.0.0.1") == True
        assert is_blocked_ip("127.0.0.100") == True

    def test_private_class_a_blocked(self):
        assert is_blocked_ip("10.0.0.1") == True
        assert is_blocked_ip("10.255.255.255") == True

    def test_private_class_b_blocked(self):
        assert is_blocked_ip("172.16.0.1") == True
        assert is_blocked_ip("172.31.255.255") == True

    def test_private_class_c_blocked(self):
        assert is_blocked_ip("192.168.0.1") == True
        assert is_blocked_ip("192.168.255.255") == True

    def test_link_local_blocked(self):
        assert is_blocked_ip("169.254.1.1") == True

    def test_broadcast_blocked(self):
        assert is_blocked_ip("255.255.255.255") == True

    def test_multicast_blocked(self):
        assert is_blocked_ip("224.0.0.1") == True

    def test_reserved_blocked(self):
        assert is_blocked_ip("240.0.0.1") == True

    def test_public_ip_not_blocked(self):
        assert is_blocked_ip("8.8.8.8") == False
        assert is_blocked_ip("1.1.1.1") == False
        assert is_blocked_ip("93.184.216.34") == False


class TestIsValidIPv4:
    """Tests for IPv4 validation."""

    def test_valid_ips(self):
        assert is_valid_ipv4("192.168.1.1") == True
        assert is_valid_ipv4("0.0.0.0") == True
        assert is_valid_ipv4("255.255.255.255") == True

    def test_invalid_ips(self):
        assert is_valid_ipv4("256.1.1.1") == False
        assert is_valid_ipv4("1.2.3") == False
        assert is_valid_ipv4("not.an.ip") == False
        assert is_valid_ipv4("") == False


class TestDestructiveActionDetection:
    """Tests for detecting potentially destructive actions."""

    def test_delete_all_records(self):
        is_destructive, reason = is_destructive_action("Delete All Records button", "click", {})
        assert is_destructive == True
        assert reason is not None

    def test_remove_user(self):
        is_destructive, reason = is_destructive_action("Remove User action", "click", {})
        assert is_destructive == True

    def test_destroy_action(self):
        is_destructive, reason = is_destructive_action("Destroy Database", "click", {})
        assert is_destructive == True

    def test_transfer_funds(self):
        is_destructive, reason = is_destructive_action("Transfer Funds", "click", {})
        assert is_destructive == True

    def test_purchase_item(self):
        is_destructive, reason = is_destructive_action("Purchase Item", "click", {})
        assert is_destructive == True

    def test_place_order(self):
        is_destructive, reason = is_destructive_action("Place Order Now", "click", {})
        assert is_destructive == True

    def test_normal_navigation_not_destructive(self):
        is_destructive, reason = is_destructive_action("Next Page", "click", {})
        assert is_destructive == False

    def test_login_not_destructive(self):
        is_destructive, reason = is_destructive_action("Login Button", "click", {})
        assert is_destructive == False

    def test_context_based_detection(self):
        """Test destructive action detection via context dict."""
        is_destructive, reason = is_destructive_action("OK", "click", {
            "role": "button",
            "label": "Delete Account Forever",
            "aria_label": ""
        })
        assert is_destructive == True
        assert reason is not None


class TestRedactSecrets:
    """Tests for secret redaction."""

    def test_password_redacted(self):
        text = 'password="mysecret123"'
        result = redact_secrets(text)
        assert "mysecret123" not in result
        assert "REDACTED" in result

    def test_api_key_redacted(self):
        text = 'api_key=sk-1234567890abcdef'
        result = redact_secrets(text)
        assert "sk-1234567890abcdef" not in result
        assert "REDACTED" in result

    def test_token_redacted(self):
        text = 'token=ghp_abcdefghijklmnopqrstuvwxyz123456'
        result = redact_secrets(text)
        assert "ghp_" not in result
        assert "REDACTED" in result

    def test_no_secrets_not_modified(self):
        text = "This is a normal string with no secrets"
        result = redact_secrets(text)
        assert result == text

    def test_mixed_secrets_redacted(self):
        text = 'password="test123" and api_key=sk-1234567890abcdef'
        result = redact_secrets(text)
        assert "test123" not in result
        assert "sk-1234567890abcdef" not in result
        assert result.count("REDACTED") >= 2


class TestSanitizeForDisplay:
    """Tests for display sanitization."""

    def test_removes_control_chars(self):
        text = "Hello\x00\x01\x02World"
        result = sanitize_for_display(text)
        assert "\x00" not in result
        assert "HelloWorld" in result

    def test_truncates_long_text(self):
        text = "A" * 200
        result = sanitize_for_display(text, max_length=100)
        assert len(result) == 103  # 100 + "..."
        assert result.endswith("...")

    def test_short_text_unchanged(self):
        text = "Hello World"
        result = sanitize_for_display(text, max_length=100)
        assert result == text

    def test_preserves_newlines(self):
        text = "Line1\nLine2\nLine3"
        result = sanitize_for_display(text)
        assert "\n" in result


if __name__ == "__main__":
    pytest.main([__file__, "-v"])