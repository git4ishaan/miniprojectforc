#!/usr/bin/env python3
"""
test_primes.py
Compute prime numbers - more intensive task
"""

import time
import math

def is_prime(n):
    """Check if a number is prime"""
    if n < 2:
        return False
    if n == 2:
        return True
    if n % 2 == 0:
        return False
    for i in range(3, int(math.sqrt(n)) + 1, 2):
        if n % i == 0:
            return False
    return True

print("=" * 60)
print("PRIME NUMBER COMPUTATION TASK")
print("=" * 60)

LIMIT = 50000
print(f"\nSearching for prime numbers up to {LIMIT:,}...")

start_time = time.time()
primes = [n for n in range(2, LIMIT) if is_prime(n)]
elapsed = time.time() - start_time

print(f"\n✓ Found {len(primes):,} prime numbers in {elapsed:.2f} seconds")
print(f"\nFirst 20 primes: {primes[:20]}")
print(f"Last 20 primes:  {primes[-20:]}")

print("\n" + "=" * 60)
print("TASK COMPLETED")
print("=" * 60)
