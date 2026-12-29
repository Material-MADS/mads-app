// The drawing of the Molecule3D view: a molecule in 3Dmol.js, with atoms to
// select, labels, the distance between two atoms, and a compass. It knows
// nothing about React or the keyboard.
import { atomStyle } from './moleculeStyles';

const AXES = [
  { name: 'X', color: '#e00000', direction: [1, 0, 0] },
  { name: 'Y', color: '#00a000', direction: [0, 1, 0] },
  { name: 'Z', color: '#0000e0', direction: [0, 0, 1] },
];
const COMPASS = { length: 26, margin: 42 };

let loading;

/** Load 3Dmol.js when the first molecule is shown; it is large. */
export function load3Dmol() {
  if (!loading) {
    const { onreadystatechange } = document;
    loading = import('3dmol/build/3Dmol.es6-min').then(
      ($3Dmol) => {
        // 3Dmol.js wants to look through the finished page for elements of
        // the class "viewer_3Dmoljs", and runs code from their attributes.
        // Views show HTML of other users, so it must not.
        document.onreadystatechange = onreadystatechange;
        return $3Dmol;
      },
      (error) => {
        loading = undefined; // try again with the next molecule
        throw error;
      }
    );
  }
  return loading;
}

/** Turn a vector by a quaternion. */
const turn = ([x, y, z], [qx, qy, qz, qw]) => {
  const tx = 2 * (qy * z - qz * y);
  const ty = 2 * (qz * x - qx * z);
  const tz = 2 * (qx * y - qy * x);
  return [
    x + qw * tx + qy * tz - qz * ty,
    y + qw * ty + qz * tx - qx * tz,
    z + qw * tz + qx * ty - qy * tx,
  ];
};

const drawCompass = (canvas, rotation) => {
  const context = canvas.getContext('2d');
  context.clearRect(0, 0, canvas.width, canvas.height);
  if (!rotation) return;
  const origin = [COMPASS.margin, canvas.height - COMPASS.margin];
  context.font = 'bold 14px sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.lineWidth = 3;
  AXES.map((axis) => ({ ...axis, end: turn(axis.direction, rotation) }))
    .sort((one, other) => one.end[2] - other.end[2]) // the nearest one last
    .forEach(({ name, color, end: [x, y] }) => {
      const at = (length) => [origin[0] + x * length, origin[1] - y * length];
      context.strokeStyle = color;
      context.beginPath();
      context.moveTo(...origin);
      context.lineTo(...at(COMPASS.length));
      context.stroke();
      // White around the letters, to read them on any background.
      context.strokeStyle = 'white';
      context.strokeText(name, ...at(COMPASS.length + 9));
      context.fillStyle = color;
      context.fillText(name, ...at(COMPASS.length + 9));
    });
};

/**
 * Draw a molecule.
 *
 * @param {object} $3Dmol the 3Dmol.js module
 * @param {HTMLElement} container an empty element with a size
 * @param {object[]} atoms from readMolecule
 * @param {object} options
 * @param {string} options.type one of DRAW_TYPES
 * @param {Object<string, string>} options.colors by element, in lower case
 * @param {{color: string, size: number}} options.bonds
 * @param {string} options.lineColor of the distance
 */
export function createMoleculeViewer($3Dmol, container, atoms, options) {
  const { colors = {}, bonds, lineColor } = options;
  let { type } = options;
  let labelSize = 24;
  let labels; // undefined while they are hidden
  let hasCompass = false;
  let selected = -1;
  let locked = [];
  let distance = [];

  // Transparent: the background belongs to the page, so it can be a gradient.
  const viewer = $3Dmol.createViewer(container, {
    backgroundAlpha: 0,
    disableFog: true,
  });
  if (!viewer) throw new Error('WebGL is not available');
  const model = viewer.addModel();
  model.addAtoms(atoms);

  const compass = document.createElement('canvas');
  compass.width = container.clientWidth;
  compass.height = container.clientHeight;
  compass.style.cssText =
    'position: absolute; left: 0; top: 0; pointer-events: none;';
  container.append(compass);
  const updateCompass = () =>
    drawCompass(compass, hasCompass && viewer.getView().slice(4));
  viewer.setViewChangeCallback(updateCompass);

  const styleOf = (index, highlight) =>
    atomStyle(type, {
      color: colors[atoms[index].elem.toLowerCase()],
      bonds,
      highlight,
    });
  const paint = () => {
    // One call for each color, not for each atom: every call is a search.
    const groups = {};
    atoms.forEach(({ elem }, index) => {
      (groups[elem] = groups[elem] || []).push(index);
    });
    Object.values(groups).forEach((index) =>
      model.setStyle({ index }, styleOf(index[0]))
    );
    locked.forEach((index) =>
      model.setStyle({ index }, styleOf(index, 'locked'))
    );
    if (selected >= 0 && !locked.includes(selected)) {
      model.setStyle({ index: selected }, styleOf(selected, 'selected'));
    }
    viewer.render();
  };

  const label = (text, position) =>
    viewer.addLabel(
      text,
      {
        position,
        alignment: 'center',
        fontSize: labelSize,
        fontColor: 'white',
        backgroundColor: 'black',
        backgroundOpacity: 0.5,
        padding: 1,
        inFront: true,
      },
      undefined,
      true // wait for render()
    );
  const drawLabels = (isShown) => {
    if (labels) viewer.removeLabels(labels);
    labels = isShown
      ? atoms.map(({ elem, x, y, z }) => label(elem, { x, y, z }))
      : undefined;
  };

  const drawDistance = (pair) => {
    if (distance.length) {
      viewer.removeShape(distance[0]);
      viewer.removeLabel(distance[1]);
    }
    const [start, end] = pair.map((i) => {
      const { x, y, z } = atoms[i];
      return { x, y, z };
    });
    const length = Math.hypot(
      end.x - start.x,
      end.y - start.y,
      end.z - start.z
    );
    const middle = {
      x: (start.x + end.x) / 2,
      y: (start.y + end.y) / 2,
      z: (start.z + end.z) / 2,
    };
    distance = [
      viewer.addCylinder({
        start,
        end,
        radius: 0.03,
        color: lineColor,
        fromCap: 1,
        toCap: 1,
      }),
      label(`${length.toFixed(2)} Å`, middle),
    ];
  };

  paint();
  viewer.zoomTo();
  viewer.render();

  return {
    setType(next) {
      type = next;
      paint();
    },
    toggleLabels() {
      drawLabels(!labels);
      viewer.render();
    },
    setLabelSize(size) {
      labelSize = size;
      drawLabels(!!labels);
      viewer.render();
    },
    toggleCompass() {
      hasCompass = !hasCompass;
      updateCompass();
    },
    /** Select the next (1) or the previous (-1) atom, and return it. */
    select(step) {
      selected += step;
      if (selected >= atoms.length) selected = 0;
      if (selected < 0) selected = atoms.length - 1;
      paint();
      return atoms[selected];
    },
    clearSelection() {
      selected = -1;
      locked = [];
      paint();
    },
    /** Keep the selected atom; with the second one, show their distance and return true. */
    lock() {
      if (selected < 0 || locked.includes(selected)) return false;
      locked.push(selected);
      if (locked.length < 2) {
        paint();
        return false;
      }
      drawDistance(locked);
      this.clearSelection();
      return true;
    },
    /** The picture as a data URL, on a background color or a transparent one. */
    image(background) {
      viewer.render();
      const drawing = viewer.getCanvas();
      const canvas = document.createElement('canvas');
      canvas.width = drawing.width;
      canvas.height = drawing.height;
      const context = canvas.getContext('2d');
      if (background) {
        context.fillStyle = background;
        context.fillRect(0, 0, canvas.width, canvas.height);
      }
      [drawing, compass].forEach((layer) =>
        context.drawImage(layer, 0, 0, canvas.width, canvas.height)
      );
      return canvas.toDataURL('image/png');
    },
    destroy() {
      viewer.destroy();
      compass.remove();
    },
  };
}
