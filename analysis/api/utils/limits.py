"""Limits on what one calculation request may ask of the server.

Calculations run in the web workers, and anyone can sign up, so the sizes
that come from the request are bounded (design/calculations.md). A value
out of range raises ValueError, which the API answers with 400.
"""

# Inclusive ranges.
N_ESTIMATORS = (1, 1000)   # trees in RandomForest and ExtraTrees
MAX_ITER = (1, 5000)       # iterations of MLP
N_LAYERS = (1, 10)         # hidden layers of MLP
LAYER_SIZE = (1, 1000)     # units in one hidden layer of MLP
BINS = (1, 1000)           # bins of a histogram

# Structure files the ASE view reads: file extension -> ASE format. Other
# formats are refused, so a request cannot reach ASE's rarer readers.
ASE_UPLOAD_FORMATS = {
    'cif': 'cif',
    'xyz': 'extxyz',
    'extxyz': 'extxyz',
    'txt': 'extxyz',  # the ASE view downloads "txt" as plain XYZ
    'traj': 'traj',
    'vasp': 'vasp',
    'poscar': 'vasp',
    'contcar': 'vasp',
    'pdb': 'proteindatabank',
    'json': 'json',
    'cube': 'cube',
    'xsf': 'xsf',
}
# VASP files are often named POSCAR or CONTCAR without an extension.
ASE_UPLOAD_NAMES = {'poscar': 'vasp', 'contcar': 'vasp'}


def bounded_int(value, name, limits):
    """Return value as an int, or raise ValueError if it is outside limits."""
    low, high = limits
    number = int(value)
    if not low <= number <= high:
        raise ValueError(f'{name} must be between {low} and {high}, not {number}.')
    return number


def ase_upload_format(filename):
    """Return the ASE format for an uploaded file, or raise ValueError."""
    base, extension = _split(filename)
    fmt = ASE_UPLOAD_FORMATS.get(extension) or ASE_UPLOAD_NAMES.get(base)
    if fmt is None:
        allowed = ', '.join(sorted(ASE_UPLOAD_FORMATS))
        raise ValueError(f'Unsupported file format: {filename!r}. Use one of: {allowed}.')
    return fmt


def _split(filename):
    name = filename.rsplit('/', 1)[-1].lower()
    base, dot, extension = name.rpartition('.')
    if not dot:
        return name, ''
    return base, extension
