"""Automated test runner for the Newtrition /analyze endpoint.

Usage:
    1. Start the server: uvicorn main:app --port 8000
    2. Run this script: python test_pipeline.py
"""

import asyncio
import time

import httpx

BASE_URL = "http://localhost:8000"

TEST_CASES = [
    {
        "name": "Clear misinformation",
        "post_text": "Eating eggs every day causes heart attacks. My doctor is wrong when he says they're fine. The cholesterol in eggs directly clogs your arteries.",
        "post_id": "test_001",
        "subreddit": "nutrition",
        "expect_claim": True,
    },
    {
        "name": "Correct claim",
        "post_text": "Fiber helps with digestion. Studies show that increasing dietary fiber intake improves bowel regularity and gut health.",
        "post_id": "test_002",
        "subreddit": "nutrition",
        "expect_claim": True,
    },
    {
        "name": "Outdated claim",
        "post_text": "Dietary fat is the main cause of obesity. We should all be eating low-fat diets like the experts recommended in the 90s.",
        "post_id": "test_003",
        "subreddit": "loseit",
        "expect_claim": True,
    },
    {
        "name": "Mixed evidence",
        "post_text": "Coffee is bad for you. It raises blood pressure, causes anxiety, and is basically poison for your body.",
        "post_id": "test_004",
        "subreddit": "health",
        "expect_claim": True,
    },
    {
        "name": "Not a health claim",
        "post_text": "I love cooking pasta on weekends. My grandmother's recipe is the best — she uses fresh basil and homemade sauce.",
        "post_id": "test_005",
        "subreddit": "cooking",
        "expect_claim": False,
    },
    {
        "name": "Question (not a claim)",
        "post_text": "Is keto actually good for you? I've been hearing mixed things and I'm not sure whether to try it.",
        "post_id": "test_006",
        "subreddit": "keto",
        "expect_claim": False,
    },
    {
        "name": "Vague statement",
        "post_text": "Eating healthy is important for everyone. We should all try to eat better and exercise more.",
        "post_id": "test_007",
        "subreddit": "health",
        "expect_claim": False,
    },
    {
        "name": "Supplement claim",
        "post_text": "Vitamin D supplements prevent COVID-19 infection. Everyone should be taking at least 5000 IU daily to protect themselves.",
        "post_id": "test_008",
        "subreddit": "supplements",
        "expect_claim": True,
    },
    {
        "name": "Debunking post",
        "post_text": "The myth that MSG is bad for you has been debunked. MSG is perfectly safe and the fear around it was based on flawed research from the 1960s.",
        "post_id": "test_009",
        "subreddit": "nutrition",
        "expect_claim": True,
    },
    {
        "name": "Personal anecdote",
        "post_text": "I started taking creatine last month and I feel so much stronger in the gym. My lifts have gone up across the board.",
        "post_id": "test_010",
        "subreddit": "fitness",
        "expect_claim": False,
    },
    {
        "name": "Multiple claims (seed oils)",
        "post_text": "Seed oils cause inflammation and are the root of all modern disease. Everyone should switch to butter and tallow immediately.",
        "post_id": "test_011",
        "subreddit": "nutrition",
        "expect_claim": True,
    },
]


async def run_test(client: httpx.AsyncClient, test: dict) -> dict:
    """Run a single test case and return results."""
    payload = {
        "post_text": test["post_text"],
        "post_id": test["post_id"],
        "subreddit": test["subreddit"],
    }

    start = time.time()
    try:
        resp = await client.post(f"{BASE_URL}/analyze", json=payload, timeout=30.0)
        elapsed = time.time() - start
        resp.raise_for_status()
        data = resp.json()
    except Exception as e:
        elapsed = time.time() - start
        return {
            "name": test["name"],
            "passed": False,
            "elapsed": elapsed,
            "error": str(e),
            "details": None,
        }

    # Validate has_claim matches expectation
    claim_match = data.get("has_claim") == test["expect_claim"]

    # Validate schema for claims
    schema_ok = True
    issues = []
    if data.get("has_claim"):
        required_fields = [
            "claim", "verdict", "verdict_label", "summary",
            "evidence_quality", "evidence_label", "signal_vs_noise",
            "conflicting_evidence", "papers", "actionable_takeaway",
        ]
        for field in required_fields:
            if data.get(field) is None:
                schema_ok = False
                issues.append(f"missing {field}")

        valid_verdicts = {"supported", "not_supported", "outdated", "mixed", "insufficient"}
        if data.get("verdict") and data["verdict"] not in valid_verdicts:
            schema_ok = False
            issues.append(f"invalid verdict: {data['verdict']}")

        valid_eq = {"meta-analysis", "rct", "observational", "animal", "none"}
        if data.get("evidence_quality") and data["evidence_quality"] not in valid_eq:
            schema_ok = False
            issues.append(f"invalid evidence_quality: {data['evidence_quality']}")

    passed = claim_match and schema_ok

    return {
        "name": test["name"],
        "passed": passed,
        "elapsed": elapsed,
        "error": None,
        "claim_match": claim_match,
        "schema_ok": schema_ok,
        "issues": issues,
        "details": {
            "has_claim": data.get("has_claim"),
            "claim": data.get("claim"),
            "verdict": data.get("verdict"),
            "verdict_label": data.get("verdict_label"),
            "evidence_quality": data.get("evidence_quality"),
            "num_papers": len(data.get("papers") or []),
            "summary": (data.get("summary") or "")[:100],
        },
    }


async def main():
    # Check server health first
    async with httpx.AsyncClient() as client:
        try:
            health = await client.get(f"{BASE_URL}/health", timeout=5.0)
            health.raise_for_status()
            print("Server is healthy.\n")
        except Exception as e:
            print(f"ERROR: Server not reachable at {BASE_URL}: {e}")
            print("Start the server first: uvicorn main:app --port 8000")
            return

    print(f"Running {len(TEST_CASES)} test cases...\n")
    print("=" * 80)

    passed_count = 0
    total_time = 0.0

    async with httpx.AsyncClient() as client:
        for i, test in enumerate(TEST_CASES, 1):
            print(f"\n[{i}/{len(TEST_CASES)}] {test['name']}")
            print(f"  Post: {test['post_text'][:80]}...")
            print(f"  Expect claim: {test['expect_claim']}")

            result = await run_test(client, test)
            total_time += result["elapsed"]

            if result["error"]:
                print(f"  FAIL (error): {result['error']}")
            elif result["passed"]:
                passed_count += 1
                d = result["details"]
                print(f"  PASS ({result['elapsed']:.1f}s)")
                if d["has_claim"]:
                    print(f"    Claim: {d['claim']}")
                    print(f"    Verdict: {d['verdict_label']} ({d['verdict']})")
                    print(f"    Evidence: {d['evidence_quality']}")
                    print(f"    Papers: {d['num_papers']}")
                    print(f"    Summary: {d['summary']}...")
                else:
                    print(f"    → No health claim detected (correct)")
            else:
                d = result["details"]
                print(f"  FAIL ({result['elapsed']:.1f}s)")
                if not result.get("claim_match"):
                    print(f"    Claim mismatch: got has_claim={d['has_claim']}, expected {test['expect_claim']}")
                if not result.get("schema_ok"):
                    print(f"    Schema issues: {result['issues']}")

            print("-" * 80)

    print(f"\n{'=' * 80}")
    print(f"RESULTS: {passed_count}/{len(TEST_CASES)} passed")
    print(f"Total time: {total_time:.1f}s (avg {total_time/len(TEST_CASES):.1f}s per test)")
    print("=" * 80)


if __name__ == "__main__":
    asyncio.run(main())
