ARG := $(word 2, $(MAKECMDGOALS) )


clean:
	@find . -name "*.pyc" -exec rm -rf {} \;
	@find . -name "__pycache__" -delete

test:
	uv run python manage.py test $(ARG) --parallel --keepdb

testreset:
	uv run python manage.py test $(ARG) --parallel
