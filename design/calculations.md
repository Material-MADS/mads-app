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
4. One log line tells what was calculated and how long it took (see
   [below](#timing-in-the-log)).
5. The result is returned as JSON and drawn by the view's component.

The server does not read the data source again; it calculates on the data
the browser sent.

## Saved models and prediction

- Saving a model (`prediction.api.views`, `create_with_param`) runs the
  calculation again on the server and stores the fitted estimator with
  joblib in a private file of the owner. The scikit-learn version is kept in
  the model's metadata (`versions`), because only that version reads the file
  for sure. An estimator that was trained on scaled inputs is saved together
  with its scaler, as a pipeline: the prediction page passes the values as
  they were typed.
- Prediction (`prediction.views`, the detail view's `post`) loads that file
  with `joblib.load` and predicts from the form inputs. The result can also
  be downloaded as CSV. Lines of molecules that cannot be read have no
  prediction; the page names them. The CSV file has a row for each line up to
  the last that is not empty, and the rows of unread and empty lines are
  empty. If no line can be read, the prediction fails.
- joblib files are pickles, which run code when loaded. They are safe only
  because the server writes every model file itself; users cannot upload
  model files. Keep it that way.

## Timing in the log

`run_and_log` in `analysis/api/utils/timing.py` writes one line when a
calculation ends:

```text
Calculation done: task=view type=regression rows=150 seconds=0.412
Calculation failed: task=view type=pie rows=20001 seconds=0.000 error=ValueError
```

- `task`: `view` (a view was calculated), `save-model` (a model was built to be
  saved) or `predict` (a saved model made a prediction).
- `type`: the view type, or `values` or `molecules` for a prediction. A type
  that the server does not know is written as `unknown`.
- `rows`: as counted for the limit of rows below. An image has no rows, so the
  number says nothing there.
- `seconds`: the time from start to end, which is longer when other
  calculations run at the same time.
- `error`: the type of the exception, or `returned` when the calculation
  answered with an error.

The line never holds names, values or the texts of errors. A calculation whose
worker is stopped leaves no line.

## Limits of the current design

- A calculation holds a gunicorn worker for its whole run. The app runs
  4 workers with 2 threads (`bin/start-app.sh`), so a few heavy calculations
  make the whole site slow for everybody.
- Nothing ends a long calculation. With `--threads 2`, gunicorn's `-t 360`
  only restarts a worker that hangs as a whole, not a slow request. nginx
  stops waiting after its `proxy_read_timeout` (380 seconds in the example),
  so the page shows an error while the calculation goes on.
- Nothing limits how many heavy calculations run at once, or how much memory
  they use.
- The calculation API needs a login, but anyone can sign up. The sizes
  that come from the request are bounded in `analysis/api/utils/limits.py`.
  A value out of range is refused with 400, not cut down to the limit, and
  so is saving a model with such a value:

  | What | Allowed |
  |---|---|
  | Rows of data, or lines of molecules to predict | up to 20,000 |
  | Rows for a Gaussian process | up to 2,000 |
  | Rows for KernelRidge | up to 5,000 |
  | Trees in RandomForest and ExtraTrees | 1-1000 |
  | MLP iterations | 1-5000 |
  | MLP hidden layers, units in each | 1-10, 1-1000 |
  | KFold splits | 2-100 |
  | Histogram bins | 1-1000 |
  | Pie bins (0: one slice per value) | 0-1000 |
  | Points a Gaussian process predicts | 10-500 |
  | MonteCat iterations | 50-100 with Random Forest, otherwise 100-1000 |
  | Optimizer trials, CV splits, CV repeats | 1-100, 2-20, 1-10 |
  | Descriptor bits | 1-4096 |
  | Descriptor radius, lower and upper length | 0-10 |
  | Pixels of an image | up to 25 million |

  Saved views keep their results, so a view made before a limit still shows.
- A request body can be up to 10 MB: `client_max_body_size` in nginx (413)
  and `DATA_UPLOAD_MAX_MEMORY_SIZE` in Django (400). It holds the data as
  JSON, which is usually larger than the uploaded CSV file.
- The ASE view reads uploaded structure files only in the formats listed in
  `limits.py` (CIF, XYZ, ASE trajectory, VASP, PDB, ASE JSON, cube, XSF),
  so a request cannot reach ASE's rarer readers. The temporary file is
  removed after reading.
- The ASE view writes downloads only in the formats listed there too.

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
