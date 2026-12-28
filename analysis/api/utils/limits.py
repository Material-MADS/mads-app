"""Limits on what one calculation request may ask of the server.

Calculations run in the web workers, and anyone can sign up, so the sizes
that come from the request are bounded (design/calculations.md). A value
out of range raises ValueError, which the API answers with 400.
"""
from io import BytesIO

from PIL import Image

# Inclusive ranges.
N_ESTIMATORS = (1, 1000)   # trees in RandomForest and ExtraTrees
MAX_ITER = (1, 5000)       # iterations of MLP
N_LAYERS = (1, 10)         # hidden layers of MLP
LAYER_SIZE = (1, 1000)     # units in one hidden layer of MLP
BINS = (1, 1000)           # bins of a histogram
PIE_BINS = (0, 1000)       # slices of a pie; 0 means one slice per value
N_SPLITS = (2, 100)        # folds of KFold cross-validation
GP_ELEMENTS = (10, 500)    # points a Gaussian process predicts
MONTE_CAT_ITERATIONS = (100, 1000)
MONTE_CAT_ITERATIONS_FOREST = (50, 100)  # each one trains 20 forests
TRIALS = (1, 100)          # optimizer trials, up to a minute each
CV_SPLITS = (2, 20)        # folds in one optimizer trial
CV_REPEATS = (1, 10)       # repeats of those folds
# Molecule descriptors. RDKit does not check these itself.
DESCRIPTOR_ARGS = {
    'nBits': (1, 4096),
    'radius': (0, 10),
    'lower': (0, 10),
    'upper': (0, 10),
}

# Rows of data in one request.
MAX_ROWS = 20000
# These two build a matrix of rows x rows.
MAX_ROWS_GAUSSIAN_PROCESS = 2000
MAX_ROWS_KERNEL_RIDGE = 5000

MAX_IMAGE_PIXELS = 25_000_000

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

# Formats the ASE view writes: name typed by the user -> ASE format.
ASE_DOWNLOAD_FORMATS = {
    'cif': 'cif',
    'xyz': 'xyz',
    'extxyz': 'extxyz',
    'txt': 'xyz',
    'traj': 'traj',
    'vasp': 'vasp',
    'poscar': 'vasp',
    'pdb': 'proteindatabank',
    'json': 'json',
    'xsf': 'xsf',
    'png': 'png',
}


class ImageTooLarge(ValueError):
    """An image has more than MAX_IMAGE_PIXELS."""

    def __init__(self):
        super().__init__(
            f'The image is too large. It may have up to {MAX_IMAGE_PIXELS} pixels (width x height).')


def bounded_int(value, name, limits):
    """Return value as an int, or raise ValueError if it is outside limits."""
    low, high = limits
    number = int(value)
    # Compare the value itself: int() would cut 1000.9 down to 1000.
    if not low <= float(value) <= high:
        raise ValueError(f'{name} must be between {low} and {high}, not {value}.')
    return number


def check_rows(rows, limit, what='A calculation'):
    """Raise ValueError if there are more rows than limit."""
    if rows > limit:
        raise ValueError(f'{what} takes up to {limit} rows of data, not {rows}.')


def check_request_rows(data):
    """Raise ValueError if a calculation request holds too many rows."""
    rows = count_rows(data.get('data'))
    # Tables made by another view arrive in the settings, keyed by row.
    settings = data['view'].get('settings')
    if isinstance(settings, dict):
        for key in ('featureEngineeringDS', 'propertyConversionDS'):
            table = settings.get(key)
            if isinstance(table, dict) and isinstance(table.get('data'), (dict, list)):
                rows = max(rows, len(table['data']))
    check_rows(rows, MAX_ROWS)


def count_rows(data):
    """Return the number of rows in the data of a request.

    The views send a list of rows or values, columns (name -> values), or
    either of them inside a dict, such as {'linkList': [...]}.
    """
    if isinstance(data, list):
        return len(data)
    if isinstance(data, dict):
        # Columns given as {index: value} make one row for each index that
        # appears in any of them.
        indexes = set().union(*(value for value in data.values() if isinstance(value, dict)))
        return max([len(data), len(indexes), *map(count_rows, data.values())])
    return 0


def open_image(content):
    """Open an image, or raise ImageTooLarge if it has too many pixels.

    Only the header is read here, so a small file that would unpack to a
    huge image is refused before it takes any memory.
    """
    try:
        image = Image.open(BytesIO(content))
    except Image.DecompressionBombError as error:
        raise ImageTooLarge() from error
    if image.width * image.height > MAX_IMAGE_PIXELS:
        raise ImageTooLarge()
    return image


def ase_download_format(name):
    """Return the ASE format to write, or raise ValueError."""
    fmt = ASE_DOWNLOAD_FORMATS.get(str(name or '').lower())
    if fmt is None:
        allowed = ', '.join(sorted(ASE_DOWNLOAD_FORMATS))
        raise ValueError(f'Unsupported file format: {name!r}. Use one of: {allowed}.')
    return fmt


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
