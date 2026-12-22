"""Send bounded JSON commands to one long-lived TypeScript engine per API worker."""

import asyncio
import json
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


class Rejected(Exception):
    """State could not be replayed or the proposed action was invalid."""


class Unavailable(Exception):
    """Stop the transaction if a command could not finish."""


class Engine:
    def __init__(self):
        self.child = None
        self.lock = asyncio.Lock()

    async def close(self):
        if self.child is None:
            return
        child, self.child = self.child, None
        if child.returncode is None:
            child.kill()
        await child.wait()

    async def execute(self, op, campaign_id, **data):
        try:
            payload = json.dumps({"op": op, "id": str(campaign_id), **data}, allow_nan=False).encode()
        except (ValueError, RecursionError) as exc:
            raise Rejected from exc
        if len(payload) > 128 * 1024:
            raise Rejected
        async with self.lock:
            try:
                async with asyncio.timeout(8):
                    if not self.child or self.child.returncode is not None:
                        self.child = await asyncio.create_subprocess_exec(
                            "node",
                            "--disable-proto=throw",
                            "--import",
                            "tsx",
                            "scripts/save-worker.ts",
                            env={"PATH": os.environ["PATH"]},
                            cwd=ROOT,
                            stdin=asyncio.subprocess.PIPE,
                            stdout=asyncio.subprocess.PIPE,
                            limit=128 * 1024,
                        )
                    self.child.stdin.write(payload + b"\n")
                    await self.child.stdin.drain()
                    result = json.loads(await self.child.stdout.readline())
            except asyncio.CancelledError:
                # Discard an incomplete reply, so the next caller can never read it.
                await self.close()
                raise
            except (OSError, TimeoutError, ValueError, RuntimeError) as exc:
                await self.close()
                raise Unavailable from exc
            if result.get("rejected"):
                raise Rejected
            if result.get("state", {}).get("id") != str(campaign_id):
                await self.close()
                raise Unavailable
            return result
