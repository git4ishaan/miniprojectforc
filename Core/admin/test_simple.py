#!/usr/bin/env python3
"""
test_simple.py
Simple test task for the distributed computing system
"""

import time

print("=" * 50)
print("Task execution started!")
print("=" * 50)

# Simulate some work
print("\nPhase 1: Initialization...")
time.sleep(1)

print("Phase 2: Computing...")
result = sum(range(1, 10001))
print(f"  Sum of 1-10000 = {result}")

print("\nPhase 3: Generating output...")
time.sleep(1)

print("\n" + "=" * 50)
print("Task completed successfully!")
print("=" * 50)
