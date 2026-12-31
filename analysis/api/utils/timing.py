"""Write one line to the log for each calculation (design/calculations.md)."""

import logging
from time import perf_counter

logger = logging.getLogger(__name__)


def run_and_log(task, kind, rows, calculate):
    """Run calculate() and return its result; log what it was, its time and how it ended.

    The line holds no names, values or texts of errors: they can be users' data.
    """
    start = perf_counter()
    try:
        result = calculate()
    except Exception as error:
        _log_failure(task, kind, rows, perf_counter() - start, type(error).__name__)
        raise
    seconds = perf_counter() - start

    # Some calculations answer with an error instead of raising it.
    status = result.get("status") if isinstance(result, dict) else None
    if isinstance(status, str) and status.startswith("error"):
        _log_failure(task, kind, rows, seconds, "returned")
    else:
        logger.info(
            "Calculation done: task=%s type=%s rows=%d seconds=%.3f", task, kind, rows, seconds
        )
    return result


def _log_failure(task, kind, rows, seconds, error):
    logger.warning(
        "Calculation failed: task=%s type=%s rows=%d seconds=%.3f error=%s",
        task,
        kind,
        rows,
        seconds,
        error,
    )
