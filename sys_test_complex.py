import argparse
import time
import os
import json
import random
import math
import sys

def matrix_multiplication(n):
    """Simulate CPU intensive task: multiply two n x n matrices"""
    print(f"[INFO] Starting {n}x{n} matrix multiplication...")
    A = [[random.random() for _ in range(n)] for _ in range(n)]
    B = [[random.random() for _ in range(n)] for _ in range(n)]
    C = [[0] * n for _ in range(n)]

    start = time.time()
    for i in range(n):
        for j in range(n):
            for k in range(n):
                C[i][j] += A[i][k] * B[k][j]
    end = time.time()
    print(f"[INFO] Matrix multiplication completed in {end - start:.2f}s")
    return C

def find_primes(n):
    """Find primes up to n (CPU intensive)"""
    print(f"[INFO] Finding primes up to {n}...")
    primes = []
    start = time.time()
    for num in range(2, n + 1):
        is_prime = True
        for i in range(2, int(math.sqrt(num)) + 1):
            if (num % i) == 0:
                is_prime = False
                break
        if is_prime:
            primes.append(num)
    end = time.time()
    print(f"[INFO] Found {len(primes)} primes in {end - start:.2f}s")
    return primes

def main():
    parser = argparse.ArgumentParser(description="System Verification Task")
    parser.add_argument("--data_dir", default="./data", help="Directory for input data/datasets")
    parser.add_argument("--output_dir", default="./output", help="Directory for results/models")
    args = parser.parse_args()

    print("=" * 60)
    print("SYSTEM VERIFICATION TASK STARTED")
    print("=" * 60)
    print(f"Data Directory:   {args.data_dir}")
    print(f"Output Directory: {args.output_dir}")
    print(f"Python Version:   {sys.version.split()[0]}")
    print("-" * 60)

    # 1. Verify Output Directory Exists (or Create it)
    if not os.path.exists(args.output_dir):
        print(f"[WARN] Output directory does not exist. Creating: {args.output_dir}")
        os.makedirs(args.output_dir, exist_ok=True)
    
    # 2. Check Data Directory
    if os.path.exists(args.data_dir):
        print(f"[INFO] Data directory found. Listing contents:")
        try:
             files = os.listdir(args.data_dir)
             for f in files[:5]: # List first 5
                 print(f"  - {f}")
             if len(files) > 5: print(f"  ... and {len(files)-5} more")
        except Exception as e:
            print(f"[ERROR] Failed to list data dir: {e}")
    else:
        print(f"[INFO] Data directory not found (expected if no dataset_url provided).")

    # 3. CPU Intensive Work
    # Run Matrix Mult (Heavy)
    matrix_multiplication(200) # ~1-3s depending on CPU
    
    # Run Primes (Heavy)
    find_primes(50000) # ~0.5s

    # 4. File I/O Work (Write a large dummy file)
    print("[INFO] Testing File I/O...")
    dummy_file = os.path.join(args.output_dir, "io_test.dat")
    try:
        with open(dummy_file, "wb") as f:
            # Write 5MB of random data
            f.write(os.urandom(5 * 1024 * 1024))
        print(f"[INFO] Wrote 5MB to {dummy_file}")
    except Exception as e:
        print(f"[ERROR] File I/O Failed: {e}")

    # 5. ML Artifact Simulation
    # Create fake "model.pth" and "logs.json" to test upload
    print("[INFO] Generating ML Artifacts...")
    
    model_path = os.path.join(args.output_dir, "model.pth")
    with open(model_path, "w") as f:
        f.write("This is a fake model file for testing upload.")
    print(f"[INFO] Created {model_path}")

    logs_path = os.path.join(args.output_dir, "logs.json")
    logs_data = {
        "accuracy": 0.95,
        "loss": 0.04,
        "epochs": 10,
        "device": "cpu"
    }
    with open(logs_path, "w") as f:
        json.dump(logs_data, f, indent=2)
    print(f"[INFO] Created {logs_path}")

    # 6. Final Result
    result_path = os.path.join(args.output_dir, "output.txt")
    with open(result_path, "w") as f:
        f.write("Task Completed Successfully.\n")
        f.write(f"Timestamp: {time.ctime()}\n")
        f.write(f"Stats: {json.dumps(logs_data)}\n")
    
    print("=" * 60)
    print("TASK COMPLETED SUCCESSFULLY")
    print("=" * 60)

if __name__ == "__main__":
    main()
