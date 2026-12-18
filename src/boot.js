import {launch} from './main.js'
import {moscow} from './route.js'

if(moscow){
  document.title='STRADA — Москва · Кутузовский проспект'
  const credit=document.createElement("a")
  credit.href="https://www.openstreetmap.org/copyright"
  credit.target="_blank";credit.rel="noopener"
  credit.textContent="© OpenStreetMap contributors"
  credit.style.cssText="position:fixed;bottom:2px;left:8px;z-index:5;font:11px Arial;background:#0009;color:white;padding:2px"
  document.body.append(credit)
  document.querySelector('.routeName').textContent='Кутузовский проспект'
}
launch()
