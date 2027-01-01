# =================================================================================================
# Project: CADS/MADS - An Integrated Web-based Visual Platform for Materials Informatics
#          Hokkaido University (2018)
#          Last Update: Q2 2025
# ________________________________________________________________________________________________
# Authors: Mikael Nicander Kuwahara (Lead Developer) [2021-]
#          Jun Fujima (Former Lead Developer) [2018-2021]
#          Philippe Gantzer (for predictions of models issued by Optimizer components) [2024-]
# ________________________________________________________________________________________________
# Description: Serverside (Django) Provided views for the 'Prediction' page
# ------------------------------------------------------------------------------------------------
# Notes: This is one part of the serverside module that allows the user to interact with the
#        'prediction' interface of the website. (DB and server Python methods)
# ------------------------------------------------------------------------------------------------
# References: Django platform libraries, logging libs and 'prediction'-folder's 'forms', 'models',
#             'helpers' and 'users'-folder's 'models'
# =================================================================================================

# -------------------------------------------------------------------------------------------------
# Import required Libraries
# -------------------------------------------------------------------------------------------------

import pandas as pd
from django import forms
from django.contrib import messages
from django.db.models import Q
from django.http import HttpResponse
from django.shortcuts import render
from django.urls import reverse_lazy
from django.views.generic import DeleteView, DetailView, UpdateView
from django.views.generic.edit import ModelFormMixin
from django_filters.views import FilterView
from django_tables2.views import SingleTableMixin
from rules.contrib.views import PermissionRequiredMixin

from analysis.api.utils.timing import run_and_log
from common.helpers import OwnedResourceModelFilter

from .forms import PredictionForm, PretrainedModelForm
from .helpers import PretrainedModelTable
from .models import ModelNotLoadable, PredictionInputError, PretrainedModel

# -------------------------------------------------------------------------------------------------

# -------------
# views below.
# -------------


# -------------------------------------------------------------------------------------------------
def index(request):
    return render(request, "prediction/index.html")


# -------------------------------------------------------------------------------------------------


# -------------------------------------------------------------------------------------------------
class PModelActionMixin:
    @property
    def success_msg(self):
        return NotImplemented

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        form = context["form"]
        form.fields["owner"].widget = forms.HiddenInput()
        context["form"] = form
        return context

    def get_success_url(self):
        url = reverse_lazy("prediction:model-detail", kwargs={"id": self.object.id})
        return url

    def get_form_kwargs(self, *args, **kwargs):
        kwargs = super().get_form_kwargs(*args, **kwargs)
        return kwargs

    def form_valid(self, form):
        response = super().form_valid(form)

        self.object.shared_users.clear()
        for user in form.users:
            self.object.shared_users.add(user)

        self.object.shared_groups.clear()
        for group in form.groups:
            self.object.shared_groups.add(group)

        messages.info(self.request, self.success_msg)
        return response


# -------------------------------------------------------------------------------------------------


# -------------------------------------------------------------------------------------------------
class FilteredPModelListView(SingleTableMixin, FilterView):
    model = PretrainedModel
    table_class = PretrainedModelTable
    template_name = "prediction/index.html"

    paginate_by = 10
    filterset_class = OwnedResourceModelFilter
    ordering = ["-modified", "-id"]

    def get_queryset(self):
        # Fetch only accessible data sources
        queryset = super().get_queryset()

        u = self.request.user
        g = list(u.groups.all())

        if u.is_anonymous:
            return queryset.filter(accessibility=PretrainedModel.ACCESSIBILITY_PUBLIC)

        queryset = queryset.filter(
            Q(owner=u)
            | Q(accessibility=PretrainedModel.ACCESSIBILITY_PUBLIC)
            | (
                Q(accessibility=PretrainedModel.ACCESSIBILITY_INTERNAL)
                & (Q(shared_users__in=[u]) | Q(shared_groups__in=g))
            )
        ).distinct()

        return queryset

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        qs = self.get_queryset()
        if self.request.user.is_anonymous:
            num_of_owned = 0
        else:
            num_of_owned = qs.filter(owner=self.request.user).count()

        num_of_all = qs.count()
        context["num_of_owned"] = num_of_owned
        context["num_of_shared"] = num_of_all - num_of_owned

        return context


# -------------------------------------------------------------------------------------------------


# -------------------------------------------------------------------------------------------------
class PretrainedModelDetailView(PermissionRequiredMixin, ModelFormMixin, DetailView):
    model = PretrainedModel
    pk_url_kwarg = "id"
    permission_required = "prediction.read_model"
    form_class = PredictionForm

    inputs = None
    outputs = None

    def get_success_url(self):
        url = reverse_lazy("prediction:model-detail", kwargs={"id": self.object.id})
        return url

    def get_form_kwargs(self, *args, **kwargs):
        kwargs = super().get_form_kwargs(*args, **kwargs)
        return kwargs

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)

        context["file"] = context["object"].file
        context["metadata"] = context["object"].metadata

        context["outputs"] = {"name": context["metadata"]["outports"][0]["name"]}
        context["input_type"] = (
            context["metadata"]["input_type"]
            if "input_type" in context["metadata"].keys()
            else str()
        )
        context["input_spec"] = (
            context["metadata"]["input_spec"]
            if "input_spec" in context["metadata"].keys()
            else str()
        )

        if self.inputs:
            context["inputs"] = self.inputs
        # if self.outputs:
        context["outputs"] = self.outputs

        return context

    def post(self, request, *args, **kwargs):
        self.object = self.get_object()
        form = self.get_form()
        if form.is_valid():
            as_csv = True if "predict_save" in request.POST else False
            coloratom = True if "predict_coloratom" in request.POST else False
            return self.form_valid(form, as_csv, coloratom)
        else:
            return self.form_invalid(form)

    def form_valid(self, form, as_csv: bool = False, coloratom: bool = False):
        # put logic here
        context = self.get_context_data(form=form)

        try:
            out = self.predict(form.cleaned_data, coloratom)
        except (ModelNotLoadable, PredictionInputError) as error:
            form.add_error(None, str(error))
            return self.form_invalid(form)
        self.inputs = form.cleaned_data
        self.outputs = out
        if as_csv and not coloratom and type(out) is pd.DataFrame:
            response = HttpResponse(content_type="text/csv")
            response["Content-Disposition"] = "attachment; filename=predictions.csv"
            # A row for each line, so that the file fits next to the user's list.
            lines = len(form.cleaned_data["SMILES"].rstrip().splitlines())
            # Gaps would turn whole numbers into floats.
            whole = out.select_dtypes("integer").columns
            out.astype(dict.fromkeys(whole, object)).reindex(range(lines)).to_csv(
                path_or_buf=response
            )
            return response

        context["inputs"] = form.cleaned_data
        context["outputs"] = {
            "name": self.object.metadata["outports"][0]["name"],
            "value": out,
        }
        return self.render_to_response(context)

    def predict(self, values, coloratom):
        molecules = values.get("SMILES")
        if isinstance(molecules, str):
            kind, rows = "molecules", len(molecules.splitlines())
        else:
            kind, rows = "values", 1
        return run_and_log("predict", kind, rows, lambda: self.object.predict(values, coloratom))

    def form_invalid(self, form):
        # put logic here
        return super().form_invalid(form)


# -------------------------------------------------------------------------------------------------


# -------------------------------------------------------------------------------------------------
class PretrainedModelUpdateView(PermissionRequiredMixin, PModelActionMixin, UpdateView):
    model = PretrainedModel
    form_class = PretrainedModelForm
    pk_url_kwarg = "id"
    template_name = "prediction/model_update.html"
    success_msg = "The pretrained model is updated."
    permission_required = "prediction.change_model"


# -------------------------------------------------------------------------------------------------


# -------------------------------------------------------------------------------------------------
class PretrainedModelDeleteView(PermissionRequiredMixin, DeleteView):
    model = PretrainedModel
    pk_url_kwarg = "id"
    success_url = reverse_lazy("prediction:index")
    permission_required = "prediction.delete_model"

    def form_valid(self, form):
        # Django 4.0+ deletes in form_valid(); post() no longer calls delete().
        result = super().form_valid(form)
        messages.success(self.request, "The pretrained model is deleted.")
        return result


# -------------------------------------------------------------------------------------------------
