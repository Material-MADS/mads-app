import React from "react";
import { afterEach, expect, it } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { combineReducers, createStore } from "redux";
import { DATASOURCES_SUCCESS, selectDataSource } from "../../../actions";
import { dataSources } from "../../../reducers";
import useDataSourceName from "./useDataSourceName";

afterEach(cleanup);

const Name = () => <p>[{useDataSourceName()}]</p>;

it("is the name of the selected data source, or empty", () => {
  const store = createStore(combineReducers({ dataSources }));
  render(
    <Provider store={store}>
      <Name />
    </Provider>
  );
  const name = () => screen.getByText(/^\[/).textContent;
  expect(name()).toBe("[]");

  // A saved workspace names its data source before the list has arrived.
  act(() => {
    store.dispatch(selectDataSource("b"));
  });
  expect(name()).toBe("[]");

  act(() => {
    store.dispatch({
      type: DATASOURCES_SUCCESS,
      dataSources: [
        { id: "a", name: "Alloys" },
        { id: "b", name: "Catalysts" },
      ],
    });
  });
  expect(name()).toBe("[Catalysts]");

  act(() => {
    store.dispatch(selectDataSource("a"));
  });
  expect(name()).toBe("[Alloys]");
});
