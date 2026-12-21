# Access control

Who can see and change the resources of CADS/MADS. This describes the
current rules in the code; change this document together with the code.

## Resources

Three kinds of resources belong to a user (`common/models.py`,
`OwnedResourceModel`):

| Resource | Model | Lists |
|---|---|---|
| Data source (an uploaded CSV file) | `datamanagement.models.DataSource` | Data Management page, Analysis page (through the API) |
| Workspace (saved views of an analysis) | `analysis.models.Workspace` | Analysis page |
| Pretrained model (a model saved from an analysis) | `prediction.models.PretrainedModel` | Prediction page |

Each has an owner and an accessibility:

| Accessibility | Who can read it |
|---|---|
| Private (`pri`, the default) | the owner |
| Internal (`int`) | the owner, and the users and groups it is shared with (`shared_users`, `shared_groups`) |
| Public (`pub`) | everybody, including visitors who are not logged in |

## Lists

Every list shows a user the same set: their own resources, public ones, and
internal ones shared with them. Visitors who are not logged in see public
resources only. Administrators get no exception in the lists.

For data sources the filter is `DataSource.visible_to`, used by both the
Data Management page and the API. Workspaces and models still repeat the
same filter in each view (`analysis/views.py`, `analysis/api/views.py`,
`prediction/views.py`, `prediction/api/views.py`).

The "owned" lists of the workspace and model APIs
(`analysis:workspace-api-owned`, `prediction:models-api-owned`) need a login
and answer 403 to visitors.

Tests: `datamanagement/tests/test_visibility.py`, `madsapp/tests/test_api.py`.

## Single resources

Opening, changing and deleting one resource is checked with django-rules
(`common/rules.py`, and `rules.py` in each app):

| Action | Allowed for |
|---|---|
| Read | public resources; the owner; users and groups an internal resource is shared with; superusers |
| Change, delete | the owner; superusers |
| Create | any logged-in user |

The contents of a data source (`datamanagement:datasource_content`) answer
404 for an unknown ID and 403 when reading is not allowed. Uploaded files
are served by django-private-storage, which applies the same read rule
(`datamanagement.models.allow_custom_users`).

In the workspace and model APIs, `IsOwnerOrReadOnly` refuses creating and
changing to visitors before any object is looked up (403), so a request
without a login never reaches code that needs an owner.

Tests: `datamanagement/tests/test_rules.py`, `madsapp/tests/test_pages.py`,
`madsapp/tests/test_api.py`.

## Calculations

- The calculation API (`analysis:analysis-view-update`) needs a login, like
  the other APIs (the project default, `IsAuthenticated`). It uses the
  server's CPU and memory, and the browser sends the data in the request, so
  without a login anyone could make the server calculate.
- The "New analysis" page (`analysis:workspace-new`) needs a login too:
  most views on it calculate through that API. Anonymous visitors are sent
  to the login page.
- Anonymous visitors still see public workspaces: a saved workspace keeps
  the results of its views, and opening it does not calculate. If they
  change a view's settings, the app asks them to log in.
- Anyone can sign up when `APP_DISABLE_SIGNUP` is not `True`, so a login
  identifies who calculates but does not limit how much; see the limits in
  [calculations.md](calculations.md).

## Administrators

- Superusers manage users and all resources in the Django admin site
  (`/admin/`), as the server manual describes.
- In the app itself, superusers do not see other users' private resources in
  the lists, but can open, change and delete any resource by its URL.
- Staff users who are not superusers have no extra rights in the app.

## Open decisions

- **Superuser access by URL.** Keep it (for support), restrict it to the
  admin site, or keep it and log every access to another user's private
  resource.

