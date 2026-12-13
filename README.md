[//]: # (==============================================================================================================)
[//]: # (This is the Main ReadMe file for the CADS/MADS project)
[//]: # (Description: How to set up the project server from Git, how to manage it as well as credits to the developers)
[//]: # (==============================================================================================================)

[![License: MIT](https://img.shields.io/github/license/vintasoftware/django-react-boilerplate.svg)](LICENSE.txt)

# MADS/CADS Application (madsapp)

MADS/CADS is an integrated web-based visual platform for Materials/Catalysts Informatics.
The platform helps material scientists design new materials with:

- Sharing of material data and analysis tools,
- Support for trial-and-error process of data analysis with user-friendly interactive visual interfaces.

## Running

### Requirements

- node.js 14.16.1
  - yarn 1.22.19
- Python 3.9
  - pip 22.3.1
  - pipenv 2022.11.30
  - django 3.2.15

### Setup

- On project root, do the following:
- Create a copy of the following setting files from templates:
  - `.env.example` -> `.env`
  - `madsapp/settings/local.py.example` -> `madsapp/settings/local.py`

### Install Dependencies

- Open a command line window and go to the project's directory.
- Python packaging and dependency management
  ```
  # Install python packages.
  pipenv install --dev
  ```
  If you have any problems, please confirm Python version, pip version and pipenv version.<br>
  And don't forget to remove virtualenv before you retry "pipenv install --dev".
  ```
  pipenv --rm
  ```
- Install javascript packages by yarn.
  ```
  yarn --dev --frozen-lockfile
  ```

### Running the project

- Open a command line window and go to the project's directory.
  ```
  yarn run start
  ```
- Open another command line window and go to the project's directory.
  ```
  # Activate python virtualenv.
  pipenv shell
  ```
- Create the migrations for `users` app with:
  ```
  python manage.py makemigrations
  ```
  If you have any problems at this point, please consider to install and update to the proper setuptools, before trying again.
  ```
  pipenv run pip install setuptools==68.2.2
  ```
- Run the migrations:
  ```
  python manage.py migrate
  ```
- Run the server app:
  ```
  python manage.py runserver
  ```

### Missing Data Info

If you have an old database for your previous version of CADS and notice that some or all of that data does not contain file size info or number of rows and columns, then 
- close the server, 
- run the script below 
  ```  
    python manage.py backfill_file_size
  ```
- and restart 

and all the old data should have the correct info. New data added after the feature update will get the correct meta data added automatically.


### docker-compose

A docker-compose setting example is included. You can make a copy of `docker-compose.yml.example` and `nginx/nginx.conf.example`, then edit them to fit your requirements.

`bin/appctl` runs the usual operations with Docker Compose v2 (`docker compose`) from the repository root, wherever it is called from:

```
bin/appctl start | stop | restart | status | logs [service]
bin/appctl backup            # DB dump and private_media archive in ./backups/<timestamp>/
bin/appctl update            # backup, keep the current image, git pull, build, start
bin/appctl rollback          # start the image kept by the last update
```

It never removes volumes or images. `rollback` does not undo database migrations: restore the dump that `update` took if needed. Set `BACKUP_DIR` to write backups elsewhere.

## Documentations

Visit https://cads.eng.hokudai.ac.jp/docs-static/ .

## Contributing

Please see some guide line like https://opensource.guide/how-to-contribute/ .

You may follow blow procedure:

1. Fork the repository
2. Create a branch
3. Commit changes
4. Push the branch
5. Send a pull request

## Publications

Jun Fujima, Yuzuru Tanaka, Itsuki Miyazato, Lauren Takahashi, Keisuke Takahashi
‘Catalyst Acquisition by Data Science (CADS): a web-based catalyst informatics platform for discovering catalysts’
React. Chem. Eng. (2020) 5 (5), 903-911.
https://doi.org/10.1039/D0RE00098A

## License

[MIT License](LICENSE.txt)

Copyright (c) 2018-present MADS/CADS development team
