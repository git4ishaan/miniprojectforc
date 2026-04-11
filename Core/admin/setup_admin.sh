#!/bin/bash
# setup_admin.sh
# Sets up the Admin Node environment

echo "════════════════════════════════════════════════"
echo "  Admin Node Setup"
echo "════════════════════════════════════════════════"
echo ""

# Create admin directory
ADMIN_DIR=~/FOP-2026/Core/admin
mkdir -p "$ADMIN_DIR"
echo "✓ Created directory: $ADMIN_DIR"

# Create shared directories
echo ""
echo "Creating shared NFS directories..."
sudo mkdir -p /mnt/shared/tasks /mnt/shared/results 2>/dev/null
sudo chmod 777 /mnt/shared/tasks /mnt/shared/results 2>/dev/null

if [ -d /mnt/shared/tasks ] && [ -d /mnt/shared/results ]; then
    echo "✓ Shared directories ready:"
    echo "  - /mnt/shared/tasks"
    echo "  - /mnt/shared/results"
else
    echo "⚠ Could not create shared directories (need sudo)"
    echo "  Run manually: sudo mkdir -p /mnt/shared/tasks /mnt/shared/results"
    echo "                sudo chmod 777 /mnt/shared/tasks /mnt/shared/results"
fi

# Check Python3
echo ""
if command -v python3 &> /dev/null; then
    PYTHON_VER=$(python3 --version)
    echo "✓ Python3 found: $PYTHON_VER"
else
    echo "✗ Python3 not found. Install it:"
    echo "  sudo apt install python3"
    exit 1
fi

echo ""
echo "════════════════════════════════════════════════"
echo "  Setup Complete!"
echo "════════════════════════════════════════════════"
echo ""
echo "Next steps:"
echo "  1. Make sure coordinator is running:"
echo "     cd ~/FOP-2026/Core/coordinator && ./coordinator"
echo ""
echo "  2. Run the Admin Node:"
echo "     cd ~/FOP-2026/Core/admin && python3 admin_node.py"
echo ""
