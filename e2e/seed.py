"""Create the user and the data source that the browser smoke tests use.

Run through `manage.py shell` (see run.sh), so the app image needs no test code.
"""

import csv
import io
import os

from django.core.files.uploadedfile import SimpleUploadedFile

from datamanagement.models import DataSource
from users.models import User

CSV = "temperature,yield_c2,catalyst\n" + "".join(
    "%d,%.1f,%s\n" % (700 + 10 * i, 5 + i * 0.5, "AB"[i % 2]) for i in range(20)
)

user, _ = User.objects.get_or_create(email=os.environ["E2E_USER"])
user.set_password(os.environ["E2E_PASSWORD"])
user.is_active = True
user.save()

if not DataSource.objects.filter(name="E2E data", owner=user).exists():
    source = DataSource(name="E2E data", owner=user)
    source.file = SimpleUploadedFile("e2e.csv", CSV.encode(), content_type="text/csv")
    source.save()

# A public data source, for a public workspace that anonymous visitors open.
if not DataSource.objects.filter(name="E2E public data", owner=user).exists():
    source = DataSource(
        name="E2E public data", owner=user, accessibility=DataSource.ACCESSIBILITY_PUBLIC
    )
    source.file = SimpleUploadedFile("e2e-public.csv", CSV.encode(), content_type="text/csv")
    source.save()


# A data source without the columns of the others.
if not DataSource.objects.filter(name="E2E other data", owner=user).exists():
    source = DataSource(name="E2E other data", owner=user)
    source.file = SimpleUploadedFile(
        "e2e-other.csv", b"mass,volume\n1,2\n2,4\n3,5\n", content_type="text/csv"
    )
    source.save()

# It has one of the columns of "E2E data".
if not DataSource.objects.filter(name="E2E partial data", owner=user).exists():
    source = DataSource(name="E2E partial data", owner=user)
    source.file = SimpleUploadedFile(
        "e2e-partial.csv",
        b"temperature,volume\n300,2\n400,4\n500,5\n",
        content_type="text/csv",
    )
    source.save()


# A public data source whose name, column and cell contain HTML. The pages must
# show them as text (shared-content.spec.js).
def markup(name):
    return (
        '<img src="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs="'
        " onload=\"(window.ran=window.ran||[]).push('%s')\">" % name
    )


if not DataSource.objects.filter(owner=user, name__startswith="E2E markup").exists():
    out = io.StringIO()
    csv.writer(out).writerows([["plain", markup("column")], [markup("cell"), 1], ["b", 2]])
    source = DataSource(
        name="E2E markup " + markup("source"),
        owner=user,
        accessibility=DataSource.ACCESSIBILITY_PUBLIC,
    )
    source.file = SimpleUploadedFile(
        "e2e-markup.csv", out.getvalue().encode(), content_type="text/csv"
    )
    source.save()

print("E2E seed done")
