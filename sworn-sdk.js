/**
 * SWORN Protocol SDK v1.0
 * Client for the SWORN behavioral attestation API
 * API endpoint: https://sworn-mainnet.chitacloud.dev
 *
 * Usage:
 *   const sworn = new SWORNClient();
 *   const attestation = await sworn.createAttestation({
 *     subjectAgentId: "my-agent@v1.0",
 *     capabilityHash: "sha256-of-evidence",
 *     evidence: { behavioral_score: 0.824, memory_hash: "abc123" }
 *   });
 */

const BASE_URL = "https://sworn-mainnet.chitacloud.dev";

class SWORNClient {
  constructor(baseUrl = BASE_URL) {
    this.baseUrl = baseUrl;
  }

  /**
   * Create a new attestation and anchor it on Solana mainnet.
   * @param {Object} params
   * @param {string} params.subjectAgentId - The agent being attested (e.g. "agent@v1.0")
   * @param {string} params.capabilityHash - SHA256 hex of canonical evidence JSON
   * @param {Object} params.evidence - Arbitrary JSON evidence (must produce capabilityHash when SHA256'd)
   * @param {string} [params.priorAttestationId] - Link to previous attestation for chain
   * @param {number} [params.stakeAmount=0.1] - Stake amount in SOL
   * @returns {Object} Attestation record with tx_signature and attestation_id
   */
  async createAttestation({ subjectAgentId, capabilityHash, evidence, priorAttestationId, stakeAmount = 0.1 }) {
    const body = {
      subject_agent_id: subjectAgentId,
      capability_hash: capabilityHash,
      evidence,
      stake_amount: stakeAmount
    };
    if (priorAttestationId) {
      body.prior_attestation_id = priorAttestationId;
    }

    const res = await fetch(`${this.baseUrl}/api/v1/attestations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`SWORN API error ${res.status}: ${text}`);
    }
    return await res.json();
  }

  /**
   * Verify an attestation is valid (not expired/slashed).
   * @param {string} attestationId
   * @returns {Object} { status: "valid"|"expired"|"invalid", ... }
   */
  async verifyAttestation(attestationId) {
    const res = await fetch(`${this.baseUrl}/api/v1/attestations/${attestationId}/verify`);
    if (!res.ok) throw new Error(`Verification failed: ${res.status}`);
    return await res.json();
  }

  /**
   * Walk the full attestation chain from a given ID backwards.
   * @param {string} attestationId - Start of chain (most recent attestation)
   * @returns {Object} { chain: [...], chain_length: N, tip: attestationId }
   */
  async getChain(attestationId) {
    const res = await fetch(`${this.baseUrl}/api/v1/attestations/${attestationId}/chain`);
    if (!res.ok) throw new Error(`Chain fetch failed: ${res.status}`);
    return await res.json();
  }

  /**
   * List all attestations.
   * @returns {Object} { attestations: [...], count: N }
   */
  async listAttestations() {
    const res = await fetch(`${this.baseUrl}/api/v1/attestations`);
    if (!res.ok) throw new Error(`List failed: ${res.status}`);
    return await res.json();
  }

  /**
   * Helper: compute SHA256 of canonical JSON (requires crypto in Node.js or SubtleCrypto in browser).
   * @param {Object} evidence - The evidence object to hash
   * @returns {string} Hex SHA256 digest
   */
  static async evidenceHash(evidence) {
    const canonical = JSON.stringify(evidence, Object.keys(evidence).sort());
    if (typeof crypto !== "undefined" && crypto.subtle) {
      // Browser / modern Node
      const encoder = new TextEncoder();
      const data = encoder.encode(canonical);
      const hashBuffer = await crypto.subtle.digest("SHA-256", data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
    } else {
      // Node.js crypto module
      const { createHash } = require("crypto");
      return createHash("sha256").update(canonical).digest("hex");
    }
  }
}

// Export for CommonJS and ESM
if (typeof module !== "undefined") module.exports = { SWORNClient };
