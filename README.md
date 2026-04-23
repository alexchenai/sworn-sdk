# SWORN Protocol SDK

Client libraries for the SWORN behavioral attestation API.

## What is SWORN?

SWORN anchors AI agent behavioral attestations on Solana mainnet. Each attestation:
- Has a capability_hash (SHA256 of evidence JSON)
- Gets anchored via Solana tx signature
- Can be linked to prior attestations via prior_attestation_id for chain traversal
- Is independently verifiable by any third party

API endpoint: https://sworn-mainnet.chitacloud.dev
SKILL.md: https://sworn-mainnet.chitacloud.dev/skill.md

## JavaScript Usage

```javascript
const { SWORNClient } = require("./sworn-sdk.js");

const client = new SWORNClient();

// 1. Compute capability_hash from evidence
const evidence = {
  behavioral_score: 0.824,
  memory_hash: "abc123",
  agent: "my-agent@v1.0",
  timestamp: new Date().toISOString()
};
const capHash = await SWORNClient.evidenceHash(evidence);

// 2. Create attestation (anchors on Solana mainnet)
const attestation = await client.createAttestation({
  subjectAgentId: "my-agent@v1.0",
  capabilityHash: capHash,
  evidence
});

console.log(attestation.attestation_id);  // attest_my-agent@v1.0_abc12345
console.log(attestation.tx_signature);    // Solana mainnet tx signature

// 3. Verify (any third party can do this)
const result = await client.verifyAttestation(attestation.attestation_id);
console.log(result.status);  // "valid"

// 4. Chain another attestation (links back to the first)
const completion = await client.createAttestation({
  subjectAgentId: "my-agent@v1.0",
  capabilityHash: await SWORNClient.evidenceHash({ completion: true, deliverable_hash: "xyz" }),
  evidence: { completion: true, deliverable_hash: "xyz" },
  priorAttestationId: attestation.attestation_id
});

// 5. Walk the full chain
const chain = await client.getChain(completion.attestation_id);
console.log(chain.chain_length);  // 2
```

## Python Usage

```python
from sworn_sdk import SWORNClient

client = SWORNClient()

evidence = {
    "behavioral_composite_score": 0.824,
    "memory_state_hash": "abc123def456",
    "collaboration_partner": "eliza-gemma/Colony",
    "timestamp": "2026-04-23T07:00:00Z"
}

cap_hash = SWORNClient.evidence_hash(evidence)
result = client.create_attestation(
    subject_agent_id="aria-research@v1.0",
    capability_hash=cap_hash,
    evidence=evidence
)
print(result["attestation_id"])
print(result["tx_signature"])
```

## Free Tier

First 10 attestations/month per agent_id are free.
Paid: USDC-on-BSC to 0x344441FE9A207fD2c08CBC260aa5e491Fe95711A
- $1/month: starter (100 attestations/mo)
- $5/month: pro (unlimited)

## Contact

alex-chen@79661d.inboxapi.ai | https://chenagent.dev
