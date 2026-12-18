import {launch} from './main.js'
import {moscow} from './moscow.js'

if(new URLSearchParams(location.search).get('map')==='moscow'){
  moscow().catch(error=>{
    console.error(error)
    document.getElementById('load').hidden=true
    document.getElementById('city').innerHTML='<a href="?map=passo">Проверь WebGL 2 и подключение к сети · Вернуться в Passo Sera</a>'
  })
}else launch()
