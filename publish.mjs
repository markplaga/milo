import {cpSync, rmSync} from 'node:fs'
// GitHub Pages serves the main branch root. Replace only generated assets.
rmSync('assets', {recursive: true, force: true})
cpSync('dist', '.', {recursive: true})
