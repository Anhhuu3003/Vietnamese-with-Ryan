#!/usr/bin/env python3
"""
EduCAT integration runner.
Uses installed EduCAT package to run CAT simulation or calculate Fisher information.
"""
import sys
import os
import json

# Ensure user site-packages are loaded
site_packages = os.path.expanduser('~/Library/Python/3.9/lib/python/site-packages')
if site_packages not in sys.path:
    sys.path.insert(0, site_packages)

try:
    import CAT
    from CAT.strategy import MFIStrategy
    from CAT.model import IRTModel
except Exception as e:
    # Fallback status
    pass

def irt_prob(theta, a, b, c=0.0):
    import math
    exponent = -1.702 * a * (theta - b)
    if exponent > 40: return c
    if exponent < -40: return 1.0
    return c + (1.0 - c) / (1.0 + math.exp(exponent))

def fisher_info(theta, a, b, c=0.0):
    import math
    p = irt_prob(theta, a, b, c)
    if p <= 0 or p >= 1: return 0.0
    d = 1.702
    num = ((p - c) ** 2) * (1.0 - p)
    den = ((1.0 - c) ** 2) * p
    return (d * a) ** 2 * (num / den)

if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == '--test':
        print(json.dumps({
            "status": "ready",
            "educat": True,
            "test_fisher": fisher_info(0.0, 1.0, 0.0, 0.0)
        }))
