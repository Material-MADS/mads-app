import isEqual from 'lodash/isEqual';
import isUndefined from 'lodash/isUndefined';
import omitBy from 'lodash/omitBy';
import { sortViews } from './layout';

/**
 * The links of a node graph are saved with the data source they were made
 * from. Versions up to 2.2.0 did not save it: such a graph gets the data
 * source that was selected when the workspace was saved.
 */
export const nameDataSourceOfGraphs = (contents) => {
  const dataSource = contents.dataSources?.selectedDataSource;
  const needsName = (data) =>
    dataSource && data?.linkList && data.dataSource === undefined;

  const graphs = (contents.views ?? []).filter((v) => v.type === 'nodeGraph');
  if (
    !graphs.some(
      ({ id, settings }) =>
        needsName(settings?.data) || needsName(contents.dataset?.[id])
    )
  )
    return contents;

  const dataset = { ...contents.dataset };
  const views = contents.views.map((view) => {
    if (!graphs.includes(view)) return view;
    if (needsName(dataset[view.id]))
      dataset[view.id] = { ...dataset[view.id], dataSource };
    const data = view.settings?.data;
    if (!needsName(data)) return view;
    return {
      ...view,
      settings: { ...view.settings, data: { ...data, dataSource } },
    };
  });
  return { ...contents, dataset, views };
};

/** What a workspace saves of the state. */
export const workspaceContents = ({
  colorTags,
  dataSources,
  dataset,
  selection,
  views,
}) => ({ colorTags, dataSources, dataset, selection, views });

// The order of the views counts, but not the positions: they also depend on
// the window. Selected points are left out, as they change with every click.
const comparable = ({ colorTags, dataSources, dataset, views }) => ({
  colorTags,
  dataSource: dataSources.selectedDataSource,
  // A view that was removed leaves an undefined entry.
  dataset: omitBy(dataset, isUndefined),
  views: sortViews(views).map(({ id, type, settings }) => ({
    id,
    type,
    settings,
  })),
});

/**
 * Whether leaving the page would lose something that the user can save.
 * "savedContents" is null for a workspace that was never saved.
 */
export const hasUnsavedChanges = ({ savedContents, userInfo, ...state }) => {
  if (!userInfo.isLoggedIn) return false;
  if (!savedContents) return state.views.length + state.colorTags.length > 0;
  return !isEqual(comparable(savedContents), comparable(state));
};
