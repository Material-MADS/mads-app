/*=================================================================================================
// Project: CADS/MADS - An Integrated Web-based Visual Platform for Materials Informatics
//          Hokkaido University (2018)
//          Last Update: Q4 2026
// ________________________________________________________________________________________________
// Authors: Mikael Nicander Kuwahara (Lead Developer) [2021-]
// ________________________________________________________________________________________________
// Description: This is the React Component for the Visualization View of the 'Molecule3D' module
// ------------------------------------------------------------------------------------------------
// Notes: 'Molecule3D' is a visualization component that displays an interactive 3D molecule in
//        numerous ways based on a range of available properties, and is rendered with the help of
//        3Dmol.js (see componentSupport/moleculeViewer.js).
// ------------------------------------------------------------------------------------------------
// References: React & prop-types Libs, 3Dmol.js,
//             and also internal support methods from VisCompUtils
=================================================================================================*/

//-------------------------------------------------------------------------------------------------
// Load required libraries
//-------------------------------------------------------------------------------------------------
import React, { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";

import { getStandarizedColor } from "./VisCompUtils";
import elements from "./data/elements";
import iconImg from "./images/webLinkIcon.png";
import scanIconImg from "./images/scanLogo.png";
import { webUrl } from "./componentSupport/safeHtml";
import { DRAW_TYPES } from "./componentSupport/moleculeStyles";
import {
  createMoleculeViewer,
  load3Dmol,
} from "./componentSupport/moleculeViewer";
import readMolecule from "./componentSupport/readMolecule";

//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
// Default Options / Settings
//-------------------------------------------------------------------------------------------------
const defaultOptions = {
  title: "Empty 3D Molecule",
  extent: { width: 500, height: 400 },
  molDrawType: DRAW_TYPES[0],
  bkgCol: "#ffffff",
  txtCol: "black",
  border: "1px solid black",
  bkgGradientEnabled: false,
  bkgGradientCols: ["white", "red", "orange", "yellow"],
  customAtomColorsEnabled: false,
  customAtomCols: [
    ["C", "purple"],
    ["H", "green"],
    ["O", "orange"],
  ],
  customBondsEnabled: false,
  customBondsColAndSize: ["gray", "0.3"],
};
//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
// Internal Support Methods
//-------------------------------------------------------------------------------------------------
const countText = ({ atoms, bondCount }) =>
  `This molecule contains ${atoms.length} atoms and ${bondCount} bonds.`;

const atomText = ({ elem }) => {
  const element = elements.find(({ symbol }) => symbol === elem);
  if (!element) return `[Selected: ${elem}]`;
  const { name, "atomic number": number, "atomic mass": mass } = element;
  return `[Selected: ${elem} - ${name} (Z: ${number}, amu: ${mass}u)]`;
};

// The colors come from the saved workspace, which may be from a stranger. Only
// a real color gets into the style: a url() would load a picture from anywhere.
const gradient = (colors) => {
  const step = 100 / (colors.length - 1);
  const stops = colors.map(
    (color, i) => `${getStandarizedColor(color)} ${Math.round(step * i)}%`
  );
  return `linear-gradient(135deg, ${stops.join(", ")})`;
};

// The color of the text, or another one if it would not be seen.
const readableColor = (color, background) => {
  if (getStandarizedColor(background) !== getStandarizedColor(color))
    return color;
  return getStandarizedColor(background) === "#000000" ? "white" : "black";
};

// The keys go to the picture under the mouse, but not while the user types.
const isTyping = ({ target }) =>
  target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName);

const openImage = (url) => {
  const page = window.open();
  if (!page) return; // blocked by the browser
  const image = page.document.createElement("img");
  image.src = url;
  page.document.body.append(image);
};

const EMPTY = { count: "", atom: "", hasFailed: false };
//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
// This Visualization Component Creation Method
//-------------------------------------------------------------------------------------------------
export default function Molecule3D({ data, options }) {
  const stage = useRef(null);
  const isMouseOver = useRef(false);
  const [info, setInfo] = useState(EMPTY);
  const [hasOverlay, setHasOverlay] = useState(true);
  const [hasInstructions, setHasInstructions] = useState(false);

  const { data: text, fileExt, name, formula, url, smiles } = data || {};
  const settings = { ...defaultOptions, ...options };
  const width =
    parseInt(settings.extent.width, 10) || defaultOptions.extent.width;
  const height =
    parseInt(settings.extent.height, 10) || defaultOptions.extent.height;

  const { hasFailed } = info;
  const background = getStandarizedColor(
    hasFailed ? defaultOptions.bkgCol : settings.bkgCol
  );
  const textColor = readableColor(
    hasFailed ? defaultOptions.txtCol : settings.txtCol,
    background
  );

  // Draw the molecule again if the data or the settings change.
  useEffect(() => {
    setInfo(EMPTY);
    if (!fileExt) return undefined;

    let isCurrent = true;
    let viewer;
    let molecule;

    const onKeyDown = (event) => {
      if (!viewer || !isMouseOver.current || isTyping(event)) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const { code } = event;
      const key = event.key.toLowerCase();
      const isNumpad = code.startsWith("Numpad");
      const digit = Number((code.match(/^(?:Digit|Numpad)(\d)$/) || [])[1]);
      const setAtom = (atom) =>
        setInfo({ ...EMPTY, count: countText(molecule), atom });

      if (isNumpad && digit >= 1 && digit <= 3) viewer.setLabelSize(12 * digit);
      else if (!isNumpad && digit >= 1 && digit <= 5)
        viewer.setType(DRAW_TYPES[digit - 1]);
      else if (key === "c") viewer.toggleCompass();
      else if (key === "l") viewer.toggleLabels();
      else if (key === "x") {
        openImage(
          viewer.image(
            settings.bkgGradientEnabled ? undefined : settings.bkgCol
          )
        );
      } else if (key === "arrowright") setAtom(atomText(viewer.select(1)));
      else if (key === "arrowleft") setAtom(atomText(viewer.select(-1)));
      else if (key === "escape") {
        viewer.clearSelection();
        setAtom("");
      } else if (key === "p") {
        if (viewer.lock()) setAtom("");
      } else return;
      event.preventDefault();
    };

    const draw = async () => {
      const $3Dmol = await load3Dmol();
      if (!isCurrent) return;
      try {
        molecule = readMolecule($3Dmol, text, fileExt);
      } catch (error) {
        console.warn("The molecule cannot be read:", error);
        setInfo({
          ...EMPTY,
          count: "This is not a proper molecule.",
          hasFailed: true,
        });
        return;
      }
      const [bondColor, bondSize] = settings.customBondsColAndSize;
      viewer = createMoleculeViewer($3Dmol, stage.current, molecule.atoms, {
        type: settings.molDrawType,
        colors: settings.customAtomColorsEnabled
          ? Object.fromEntries(
              settings.customAtomCols.map(([element, color]) => [
                element.toLowerCase(),
                getStandarizedColor(color),
              ])
            )
          : {},
        bonds: settings.customBondsEnabled
          ? {
              color: getStandarizedColor(bondColor),
              size: parseFloat(bondSize),
            }
          : {},
        lineColor: getStandarizedColor(
          readableColor(settings.txtCol, settings.bkgCol)
        ),
      });
      setInfo({ ...EMPTY, count: countText(molecule) });
    };

    document.addEventListener("keydown", onKeyDown);
    draw().catch((error) => {
      console.error("The molecule cannot be drawn:", error);
      if (isCurrent)
        setInfo({ ...EMPTY, count: "The molecule cannot be drawn." });
    });
    return () => {
      isCurrent = false;
      document.removeEventListener("keydown", onKeyDown);
      if (viewer) viewer.destroy();
    };
    // Everything that is used here comes from these two.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, options]);

  let title = name || settings.title;
  if (!name && ["xyz", "cif"].includes(fileExt)) title = `${fileExt} molecule`;
  if (hasFailed) title = "MOL DATA ERROR";
  const link = !hasFailed && url && webUrl(url);
  const scanLink =
    smiles &&
    `https://scan.sci.hokudai.ac.jp/map-search?q=${smiles}&search-target=smiles&sort=id&order=asc&page=1`;

  // Add the VizComp to the DOM
  return (
    <div>
      <div style={{ position: "relative" }}>
        {hasOverlay && (
          <div
            style={{
              position: "absolute",
              zIndex: 1,
              margin: "10px",
              width: `${width - 20}px`,
              color: textColor,
              fontSize: "18px",
              fontWeight: "bold",
              textAlign: "center",
              pointerEvents: "none",
            }}
          >
            {scanLink && (
              <a
                href={scanLink}
                target="_blank"
                rel="noopener noreferrer"
                style={{ float: "left", pointerEvents: "auto" }}
              >
                <img src={scanIconImg} width="30" alt="SCAN" />
              </a>
            )}
            {link && (
              <a
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                style={{ float: "right", pointerEvents: "auto" }}
              >
                <img src={iconImg} width="30" alt="Further details" />
              </a>
            )}
            <div name="cd-overlayTxt1">{title}</div>
            <div name="cd-overlayTxt2" style={{ fontSize: "14px" }}>
              {!hasFailed &&
                `${formula || ""}`
                  .split(/(\d+)/)
                  .map((part, i) => (i % 2 ? <sub key={i}>{part}</sub> : part))}
            </div>
            <div
              name="cd-overlayTxt3"
              style={{ fontSize: "11px", fontWeight: "normal" }}
            >
              {info.count}
              {info.atom && (
                <div style={{ fontWeight: "bold" }}>{info.atom}</div>
              )}
            </div>
          </div>
        )}
        <div
          ref={stage}
          onMouseEnter={() => {
            isMouseOver.current = true;
          }}
          onMouseLeave={() => {
            isMouseOver.current = false;
          }}
          onDoubleClick={() => setHasOverlay((isShown) => !isShown)}
          style={{
            position: "relative",
            boxSizing: "content-box",
            width: `${width}px`,
            height: `${height}px`,
            border: settings.border,
            background:
              settings.bkgGradientEnabled && !hasFailed
                ? gradient(settings.bkgGradientCols)
                : background,
          }}
        />
      </div>
      <div
        onClick={() => setHasInstructions((isShown) => !isShown)}
        style={{
          width: `${width - 20}px`,
          textAlign: "left",
          lineHeight: 1.0,
          cursor: "pointer",
        }}
      >
        <div style={{ fontSize: "14px", fontWeight: "bold" }}>
          Click to show Full Instructions:
        </div>
        {hasInstructions && (
          <div style={{ fontSize: "10px" }}>
            Double click to toggle overlay visibilty. Use Numbers 1-5 for 3D
            types.
            <br />
            Press &apos;c&apos; to toggle compass visibility. Press
            &apos;l&apos;[L] to toggle Atom Labels visibility.
            <br />
            Press NumPad 1, 2 or 3 for Atom Labels size. Press &apos;x&apos; to
            generate image in new tab.
            <br />
            Press Left or Right Arrow key to circulate selected Atom. Press
            &apos;p&apos; to lock selection. Esc to reset.
          </div>
        )}
      </div>
    </div>
  );
}
//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
// This Visualization Component's Allowed and expected Property Types
//-------------------------------------------------------------------------------------------------
Molecule3D.propTypes = {
  data: PropTypes.shape({
    name: PropTypes.string,
    formula: PropTypes.string,
    url: PropTypes.string,
    smiles: PropTypes.string,
    data: PropTypes.string,
  }),
  options: PropTypes.shape({
    title: PropTypes.string,
    extent: PropTypes.shape({
      width: PropTypes.number,
      height: PropTypes.number.isRequired,
    }),
    molDrawType: PropTypes.string,
    bkgCol: PropTypes.string,
    txtCol: PropTypes.string,
    border: PropTypes.string,
    bkgGradientEnabled: PropTypes.bool,
    bkgGradientCols: PropTypes.arrayOf(PropTypes.string),
    customAtomColorsEnabled: PropTypes.bool,
    customAtomCols: PropTypes.arrayOf(PropTypes.arrayOf(PropTypes.string)),
    customBondsEnabled: PropTypes.bool,
    customBondsColAndSize: PropTypes.arrayOf(PropTypes.string),
  }),
};
//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
// This Visualization Component's default initial start Property Values
//-------------------------------------------------------------------------------------------------
Molecule3D.defaultProps = {
  data: {},
  mappings: {},
  options: defaultOptions,
};
//-------------------------------------------------------------------------------------------------
