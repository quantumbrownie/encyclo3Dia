"""Trains the small network on the Computer page and saves it, with some digits it never saw while learning.

    python make.py digits.csv.gz ../../../site/data/digits.json

digits.csv.gz is the copy of "Optical Recognition of Handwritten Digits" (Alpaydin and Kaynak, CC BY 4.0) that comes
with scikit-learn, in sklearn/datasets/data: 1,797 rows of 64 greys from 0 to 16, then the digit. Needs numpy.
In the result, a and b are the weights of the two layers in hundredths, one row for each neuron with its bias last.
test holds [digit, 64 greys]. right is the share of unseen digits it reads correctly."""
import json, sys
import numpy as np

D = np.loadtxt(sys.argv[1], delimiter=',')
rng = np.random.default_rng(4)
D = D[rng.permutation(len(D))]
X, y = D[:, :64] / 16, D[:, 64].astype(int)
n, hidden = 1400, 16
X1 = np.c_[X, np.ones(len(X))]
A = rng.normal(0, .3, (hidden, 65)); B = rng.normal(0, .3, (10, hidden + 1))
run = lambda A, B, X1: (H := np.maximum(0, X1 @ A.T), np.c_[H, np.ones(len(H))] @ B.T)
state = [np.zeros_like(A), np.zeros_like(A), np.zeros_like(B), np.zeros_like(B)]
for t in range(1, 6001):
    i = rng.integers(0, n, 64)
    H, O = run(A, B, X1[i])
    P = np.exp(O - O.max(1, keepdims=True)); P /= P.sum(1, keepdims=True)
    P[np.arange(64), y[i]] -= 1
    gB = P.T @ np.c_[H, np.ones(64)] / 64 + 2e-3 * B
    gA = ((P @ B[:, :hidden]) * (H > 0)).T @ X1[i] / 64 + 2e-3 * A
    for W, g, m, v in ((A, gA, state[0], state[1]), (B, gB, state[2], state[3])):
        m += .1 * (g - m); v += .001 * (g * g - v)
        W -= .004 * (m / (1 - .9 ** t)) / (np.sqrt(v / (1 - .999 ** t)) + 1e-8)
A, B = np.rint(A * 100), np.rint(B * 100)
right = (run(A / 100, B / 100, X1[n:])[1].argmax(1) == y[n:])
print('unseen digits read correctly:', right.sum(), 'of', len(right))
guess = run(A / 100, B / 100, X1)[1].argmax(1)
test = [[int(y[i]), (X[i] * 16).astype(int).tolist()] for d in (3, 8, 0, 5, 7, 2, 9, 4, 6, 1) for i in [k for k in range(n, len(X)) if y[k] == d and guess[k] == d][:2]]
wrong = [k for k in range(n, len(X)) if guess[k] != y[k]][:1]
test[7:7] = [[int(y[k]), (X[k] * 16).astype(int).tolist()] for k in wrong]
json.dump({'right': round(float(right.mean()), 3), 'seen': n, 'unseen': int(len(right)), 'a': A.astype(int).tolist(), 'b': B.astype(int).tolist(), 'test': test}, open(sys.argv[2], 'w'), separators=(',', ':'))
