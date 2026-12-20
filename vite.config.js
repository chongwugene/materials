import {copyFileSync,mkdirSync} from 'node:fs'
export default {base:'./',build:{target:'es2022'},plugins:[{name:'english-model',writeBundle(){
  mkdirSync('dist/ocr',{recursive:true})
  copyFileSync('node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz','dist/ocr/eng.traineddata.gz')
}}]}
