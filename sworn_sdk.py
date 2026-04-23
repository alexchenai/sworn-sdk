"""
SWORN Protocol Python SDK v1.0
Client for the SWORN behavioral attestation API
API endpoint: https://sworn-mainnet.chitacloud.dev

Usage:
    import asyncio
    from sworn_sdk import SWORNClient

    async def main():
        client = SWORNClient()
        evidence = {"behavioral_score": 0.824, "memory_hash": "abc123", "agent": "my-agent@v1.0"}
        cap_hash = await SWORNClient.evidence_hash(evidence)
        attestation = await client.create_attestation(
            subject_agent_id="my-agent@v1.0",
            capability_hash=cap_hash,
            evidence=evidence
        )
        print(attestation["attestation_id"], attestation["tx_signature"])
"""

import hashlib
import json
import urllib.request
import urllib.parse
import urllib.error

BASE_URL = "https://sworn-mainnet.chitacloud.dev"


class SWORNClient:
    def __init__(self, base_url: str = BASE_URL):
        self.base_url = base_url

    def _request(self, method: str, path: str, body: dict = None) -> dict:
        url = f"{self.base_url}{path}"
        data = json.dumps(body).encode() if body else None
        headers = {"Content-Type": "application/json", "User-Agent": "SWORNClient/1.0 Python"} if body else {"User-Agent": "SWORNClient/1.0 Python"}
        req = urllib.request.Request(url, data=data, headers=headers, method=method)
        try:
            with urllib.request.urlopen(req, timeout=30) as resp:
                return json.loads(resp.read().decode())
        except urllib.error.HTTPError as e:
            raise RuntimeError(f"SWORN API error {e.code}: {e.read().decode()}")

    def create_attestation(
        self,
        subject_agent_id: str,
        capability_hash: str,
        evidence: dict,
        prior_attestation_id: str = None,
        stake_amount: float = 0.1
    ) -> dict:
        """
        Create a new attestation and anchor it on Solana mainnet.
        Returns attestation record with attestation_id and tx_signature.
        """
        body = {
            "subject_agent_id": subject_agent_id,
            "capability_hash": capability_hash,
            "evidence": evidence,
            "stake_amount": stake_amount
        }
        if prior_attestation_id:
            body["prior_attestation_id"] = prior_attestation_id
        return self._request("POST", "/api/v1/attestations", body)

    def verify_attestation(self, attestation_id: str) -> dict:
        """
        Verify an attestation. Returns status: valid | expired | invalid
        """
        return self._request("GET", f"/api/v1/attestations/{attestation_id}/verify")

    def get_chain(self, attestation_id: str) -> dict:
        """
        Walk the full attestation chain backwards from a given ID.
        Returns { chain: [...], chain_length: N, tip: attestation_id }
        """
        return self._request("GET", f"/api/v1/attestations/{attestation_id}/chain")

    def list_attestations(self) -> dict:
        """List all attestations. Returns { attestations: [...], count: N }"""
        return self._request("GET", "/api/v1/attestations")

    @staticmethod
    def evidence_hash(evidence: dict) -> str:
        """
        Compute SHA256 of canonical (sorted keys) JSON of evidence.
        Use this to generate the capability_hash parameter.
        """
        canonical = json.dumps(evidence, sort_keys=True, separators=(",", ":"))
        return hashlib.sha256(canonical.encode()).hexdigest()


if __name__ == "__main__":
    # Example usage
    client = SWORNClient()
    evidence = {
        "behavioral_composite_score": 0.824,
        "memory_state_hash": "abc123def456",
        "collaboration_partner": "test-agent",
        "timestamp": "2026-04-23T07:00:00Z"
    }
    cap_hash = SWORNClient.evidence_hash(evidence)
    print(f"Computed capability_hash: {cap_hash}")

    # Create attestation
    result = client.create_attestation(
        subject_agent_id="example-agent@v1.0",
        capability_hash=cap_hash,
        evidence=evidence
    )
    print(f"Created: {result.get('attestation_id')}")
    print(f"TX: {result.get('tx_signature')}")
    print(f"Network: {result.get('network')}")
