#=================================================================================================
# Project: CADS/MADS - An Integrated Web-based Visual Platform for Materials Informatics
#          Hokkaido University (2018)
#          Last Update: Q3 2025
# ________________________________________________________________________________________________
# Authors: Shotaro Okamoto [2025]
# ________________________________________________________________________________________________
# Description: Serverside (Django) rest api utils for the 'Analysis' page involving
#              'Atomic Simulation Environment' components
# ------------------------------------------------------------------------------------------------
# Notes:  This is one of the REST API parts of the 'analysis' interface of the website that
#         allows serverside work for the 'Ase' component.
# ------------------------------------------------------------------------------------------------
# References: logging, numpy, tempfile, os, base64, io, ase, aselibs
#=================================================================================================

#-------------------------------------------------------------------------------------------------
# Import required Libraries
#-------------------------------------------------------------------------------------------------
import logging
import numpy as np
import tempfile
import os
from ase.io import read ,write
import base64
from ase import Atoms 
from ase.cell import Cell
from ase.atom import Atom
from ase.visualize import view
from io import BytesIO, StringIO
from ase.geometry import cellpar_to_cell

from .limits import ase_upload_format

#-------------------------------------------------------------------------------------------------


#-------------------------------------------------------------------------------------------------
def read_traj_with_ase(binary_data, fmt):
    # ASE reads from a path, so write the upload to a temporary file and
    # remove it afterwards, also when reading fails.
    fd, path = tempfile.mkstemp()
    try:
        with os.fdopen(fd, 'wb') as temp_file:
            temp_file.write(binary_data)
        return read(path, format=fmt)
    finally:
        os.remove(path)
#-------------------------------------------------------------------------------------------------


#-------------------------------------------------------------------------------------------------
def get_ase(data):

    options = data.get('view', {}).get('settings', {}).get('options', {})
    something = options.get('something')
    
    result = {}

    if not something or not options.get(something):
        result["content"] = "No something provided"
        return result

    if(something == "upload"):
        base64_data = data['view']['settings']['options']['upload']['buffer']
        filename = data['view']['settings']['options']['upload']['name']
        fmt = ase_upload_format(filename)
        binary_data = base64.b64decode(base64_data)
        atoms = read_traj_with_ase(binary_data,fmt)
        result["cell"] = atoms.get_cell()
        result["numbers"] = atoms.get_atomic_numbers()
        result["positions"] = atoms.get_positions().tolist()
        result["pbc"] = atoms.pbc
        result["cellpar"] = atoms.get_cell_lengths_and_angles()
        result["uploaded"] = True
    elif(something == "download"):
        download_data = data['view']['settings']['options']['download']
        celldata = download_data['cell']
        atomsdata = download_data['atoms']
        positions = download_data['positions']
        pbc = download_data['pbc']
        format = download_data['format']
        cell = Cell(celldata)
        atoms_list = [Atom(symbol=Z,position=pos) for Z,pos in zip(atomsdata, positions)]
        atoms = Atoms(atoms_list,cell = cell,pbc=pbc)
        if(format in [ "traj","png","cif"]):
            buffer = BytesIO()
            write(buffer, atoms, format = format)
            file_data = buffer.getvalue()
        else:
            buffer = StringIO()
            if(format == "txt"):
                format = "xyz"
            write(buffer, atoms, format = format)
            file_data = buffer.getvalue().encode("utf-8") 
        encoded = base64.b64encode(file_data).decode('ascii')
        result['file'] = encoded
    else:
        result["content"] = "No"

    return result
#-------------------------------------------------------------------------------------------------

