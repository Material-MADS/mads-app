import { useSelector } from 'react-redux';

/**
 * The name of the data source that is selected in the workspace. Empty while
 * none is selected and until the list of data sources has arrived.
 */
export default function useDataSourceName() {
  return useSelector(({ dataSources: { items, selectedDataSource } }) => {
    const selected = items.find((item) => item.id == selectedDataSource);
    return selected ? selected.name : '';
  });
}
