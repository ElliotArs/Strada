import {launch} from './main.js'
import {moscow} from './route.js'

if(moscow){
  document.title='STRADA — Москва · Кутузовский проспект'
  document.querySelector('.routeName').textContent='Кутузовский проспект'
}
launch()
