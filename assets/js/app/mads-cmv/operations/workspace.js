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
