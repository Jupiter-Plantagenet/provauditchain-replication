#!/usr/bin/env python3
"""
Generate gas breakdown figure for ProvAuditChain paper.
Uses measured gas values from PureChain and Arbitrum Sepolia.
"""

import matplotlib.pyplot as plt
import numpy as np

# Measured gas values (from gas-measurements-*.json)
data = {
    'PureChain': {
        'requestAudit': 28410,
        'recordAuditResult': 121453
    },
    'Arbitrum Sepolia': {
        'requestAudit': 46212,
        'recordAuditResult': 158093
    }
}

# Colors matching the paper (babyblue and lightsalmon)
colors = {
    'requestAudit': '#89CFF0',      # babyblue
    'recordAuditResult': '#FFA07A'  # lightsalmon
}

# Create figure
fig, ax = plt.subplots(figsize=(8, 5))

# Bar positions
networks = list(data.keys())
x = np.arange(len(networks))
width = 0.35

# Create bars
bars1 = ax.bar(x - width/2, [data[n]['requestAudit'] for n in networks],
               width, label='requestAudit', color=colors['requestAudit'], edgecolor='black', linewidth=0.5)
bars2 = ax.bar(x + width/2, [data[n]['recordAuditResult'] for n in networks],
               width, label='recordAuditResult', color=colors['recordAuditResult'], edgecolor='black', linewidth=0.5)

# Add value labels on bars
def add_labels(bars):
    for bar in bars:
        height = bar.get_height()
        ax.annotate(f'{int(height):,}',
                    xy=(bar.get_x() + bar.get_width() / 2, height),
                    xytext=(0, 3),
                    textcoords="offset points",
                    ha='center', va='bottom', fontsize=10, fontweight='bold')

add_labels(bars1)
add_labels(bars2)

# Customize axes
ax.set_ylabel('Gas Used', fontsize=12, fontweight='bold')
ax.set_xlabel('Network', fontsize=12, fontweight='bold')
ax.set_xticks(x)
ax.set_xticklabels(networks, fontsize=11)
ax.set_ylim(0, 180000)

# Format y-axis with thousands separator
ax.yaxis.set_major_formatter(plt.FuncFormatter(lambda x, p: f'{int(x):,}'))

# Add grid for readability
ax.yaxis.grid(True, linestyle='--', alpha=0.7)
ax.set_axisbelow(True)

# Remove top and right spines
ax.spines['top'].set_visible(False)
ax.spines['right'].set_visible(False)

plt.tight_layout()

# Save figure
import os
script_dir = os.path.dirname(os.path.abspath(__file__))
repo_root = os.path.dirname(script_dir)
figures_dir = os.path.join(repo_root, 'figures')
os.makedirs(figures_dir, exist_ok=True)
output_path = os.path.join(figures_dir, 'gas_breakdown_without_legend2.png')
plt.savefig(output_path, dpi=300, bbox_inches='tight', facecolor='white')
print(f"Figure saved to {output_path}")

plt.close()
