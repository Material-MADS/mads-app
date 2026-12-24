# Calculations

How the Analysis page asks the server to calculate a view, and how saved
models make predictions. This describes the current design and the planned
change to a task queue.

## Current flow

1. The browser loads the contents of the selected data source
   (`datamanagement:datasource_content`) and keeps them in the page.
2. When a view needs a calculation (a histogram, a regression, an optimizer
   and so on), the browser sends the view settings **and the data** as JSON
   to `analysis:analysis-view-update` (`analysis.api.views.ViewUpdateAPIs`).
3. `process_view` in `analysis/api/utils/processor.py` picks the function for
   the view type from `processor_map` and runs it in the web request.
4. The result is returned as JSON and drawn by the view's component.

The server does not read the data source again; it calculates on the data
the browser sent.

## Saved models and prediction

- Saving a model (`prediction.api.views`, `create_with_param`) runs the
  calculation again on the server and stores the fitted estimator with
  joblib in a private file of the owner.
- Prediction (`prediction.views`, the detail view's `post`) loads that file
  with `joblib.load` and predicts from the form inputs. The result can also
  be downloaded as CSV.
- joblib files are pickles, which run code when loaded. They are safe only
  because the server writes every model file itself; users cannot upload
  model files. Keep it that way.

## Limits of the current design

- A calculation holds a gunicorn worker for its whole run. The app runs
  4 workers with 2 threads (`bin/start-app.sh`), so a few heavy calculations
  make the whole site slow for everybody.
- gunicorn ends requests after 360 seconds (`-t 360`); longer calculations
  fail.
- Nothing limits how many heavy calculations run at once, or how much memory
  they use.
- The calculation API needs a login, but anyone can sign up. The sizes
  that come from the request are bounded in `analysis/api/utils/limits.py`
  (a value out of range gets 400): trees in RandomForest and ExtraTrees
  1-1000, MLP iterations 1-5000, MLP hidden layers 1-10 with 1-1000 units
  each, histogram bins 1-1000. The number of rows is not limited.
- A request body can be up to 10 MB: `client_max_body_size` in nginx (413)
  and `DATA_UPLOAD_MAX_MEMORY_SIZE` in Django (400). It holds the data as
  JSON, which is usually larger than the uploaded CSV file.
- The ASE view reads uploaded structure files only in the formats listed in
  `limits.py` (CIF, XYZ, ASE trajectory, VASP, PDB, ASE JSON, cube, XSF),
  so a request cannot reach ASE's rarer readers. The temporary file is
  removed after reading.

## Planned: a task queue with Celery

Celery and Redis are configured (`madsapp/celery.py`, `REDIS_URL`) but have
no tasks and no worker yet. The plan:

1. Run heavy view types (regression, classification, optimizer, MLP,
   DOPtools descriptors and similar) as Celery tasks. Light ones, such as
   histograms, stay in the request.
2. The calculation API queues the task and answers at once with a task ID.
   The page asks for the state (queued, running, done, failed) and gets the
   result when it is done.
3. The number of Celery workers limits how many heavy calculations run at
   once. Each task gets its own time limit instead of the gunicorn timeout.
4. Compose gets a worker service from the same image, and `bin/appctl`
   starts, stops and backs up with it.
5. Redis is pinned to a current release (the example still uses
   `redis:3.0`).

Open questions:

- Whether results are kept after the page has fetched them, and for how
  long.
- The data travels in the request today. With a queue it could be large in
  Redis; sending the data source ID instead would need the access check of
  [access-control.md](access-control.md) in the task.
