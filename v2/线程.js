// Pages uses same-origin modules shared with the main thread. The offline
// viewer embeds classic workers, including the file:// inspection tools.
export function workshopScript(script){
 const external=typeof MODULE_WORKERS!=='undefined'&&MODULE_WORKERS
 const url=external?document.getElementById('world').dataset[script]:
   URL.createObjectURL(new Blob([script],{type:'text/javascript'}))
 return {
   create:name=>new Worker(url,{name,type:external?'module':'classic'}),
   close(){if(!external)URL.revokeObjectURL(url)}
 }
}
