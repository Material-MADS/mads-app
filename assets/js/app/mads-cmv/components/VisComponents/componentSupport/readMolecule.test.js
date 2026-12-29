import { describe, expect, test } from 'vitest';
import * as $3Dmol from '3dmol/build/3Dmol.es6-min';
import readMolecule from './readMolecule';

const cif = ({ cell, loop = '', atoms }) => `data_test
_cell_length_a ${cell[0]}
_cell_length_b ${cell[1]}
_cell_length_c ${cell[2]}
_cell_angle_alpha ${cell[3] || 90}
_cell_angle_beta ${cell[4] || 90}
_cell_angle_gamma ${cell[5] || 90}
${loop}
loop_
_atom_site_label
_atom_site_type_symbol
_atom_site_fract_x
_atom_site_fract_y
_atom_site_fract_z
${atoms.join('\n')}
`;

const read = (text, format) => readMolecule($3Dmol, text, format);
const formula = ({ atoms }) => {
  const counts = {};
  atoms.forEach(({ elem }) => {
    counts[elem] = (counts[elem] || 0) + 1;
  });
  return counts;
};
const points = ({ atoms }) =>
  atoms.map(({ x, y, z }) => [x, y, z].map((v) => Math.round(v * 100) / 100));

describe('readMolecule', () => {
  describe('CIF', () => {
    const cell = [4, 4, 4];

    test.each([
      ['_space_group_symop_operation_xyz', 'x,y,z', '1/2+x,1/2+y,1/2+z'],
      ['_symmetry_equiv_pos_as_xyz', "'x, y, z'", "'x+1/2, y+1/2, z+1/2'"],
      ['_space_group_symop.operation_xyz', '"X,Y,Z"', '"X+0.5,Y+0.5,Z+0.5"'],
    ])('fills the unit cell with the symmetry in %s', (name, ...operations) => {
      const loop = `loop_\n${name}\n${operations.join('\n')}`;
      const molecule = read(
        cif({ cell, loop, atoms: ['Fe1 Fe 0 0 0'] }),
        'cif'
      );
      expect(points(molecule)).toEqual([
        [0, 0, 0],
        [2, 2, 2],
      ]);
    });

    test('finds the operations among other columns', () => {
      const loop = `loop_
_space_group_symop_id
_space_group_symop_operation_xyz
1 x,y,z
2 '-x, 1/2+y, z'`;
      const molecule = read(
        cif({ cell, loop, atoms: ['C1 C 0.25 0.1 0'] }),
        'cif'
      );
      expect(points(molecule)).toEqual([
        [1, 0.4, 0],
        [3, 2.4, 0],
      ]);
    });

    test('shows an atom on a symmetry element once, also when it is rounded', () => {
      const loop = `loop_
_symmetry_equiv_pos_as_xyz
x,y,z
-y,x-y,z
y-x,-x,z`;
      const molecule = read(
        cif({
          cell: [3, 3, 5, 90, 90, 120],
          loop,
          atoms: ['Mo1 Mo 0.3333 0.6667 0.25', 'S1 S 0 0 0.9999'],
        }),
        'cif'
      );
      expect(formula(molecule)).toEqual({ Mo: 1, S: 1 });
    });

    test('keeps different elements that share a place', () => {
      const molecule = read(
        cif({ cell, atoms: ['A Fe 0 0 0', 'B Ni 0 0 0'] }),
        'cif'
      );
      expect(formula(molecule)).toEqual({ Fe: 1, Ni: 1 });
    });

    test('takes the atoms as they are without symmetry operations', () => {
      const molecule = read(
        cif({ cell, atoms: ['Na1 Na+ 0 0 0', 'Cl1 Cl- 1.5 0.5 0.5'] }),
        'cif'
      );
      expect(formula(molecule)).toEqual({ Na: 1, Cl: 1 });
      expect(points(molecule)[1]).toEqual([6, 2, 2]);
    });

    test('leaves out atoms without a position', () => {
      const molecule = read(
        cif({ cell, atoms: ['C1 C 0 0 0', 'H1 H ? ? ?'] }),
        'cif'
      );
      expect(formula(molecule)).toEqual({ C: 1 });
    });

    test('finds the bonds of ions', () => {
      const atoms = ['Na Na 0 0 0', 'Cl Cl 0.5 0 0'];
      expect(
        read(cif({ cell: [5.64, 5.64, 5.64], atoms }), 'cif').bondCount
      ).toBe(1);
    });
  });

  test('reads the bonds of a MOL file and their order', () => {
    const line = (x, element) =>
      `${x.toFixed(4).padStart(10)}    0.0000    0.0000 ${element}   0  0`;
    const text = [
      '',
      '',
      '',
      '  2  1  0  0  0  0            999 V2000',
      line(0, 'C'),
      line(1.2, 'O'),
      '  1  2  2  0',
      'M  END',
    ].join('\n');
    const molecule = read(text, 'mol');
    expect(formula(molecule)).toEqual({ C: 1, O: 1 });
    expect(molecule.bondCount).toBe(1);
    expect(molecule.atoms[0].bondOrder).toEqual([2]);
  });

  test('reads an XYZ file and finds the bonds', () => {
    const molecule = read(
      '3\nwater\nO 0 0 0\nH 0.96 0 0\nH -0.24 0.93 0\n',
      'xyz'
    );
    expect(formula(molecule)).toEqual({ O: 1, H: 2 });
    expect(molecule.bondCount).toBe(2);
  });

  test.each(['mol', 'xyz', 'cif'])(
    'refuses a %s file without atoms',
    (format) => {
      expect(() => read('something else\n\n\n\n', format)).toThrow();
      expect(() => read('', format)).toThrow();
      expect(() => read(undefined, format)).toThrow();
    }
  );

  test('refuses other formats', () => {
    expect(() => read('ATOM', 'pdb')).toThrow('pdb');
  });
});
