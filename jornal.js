let marcaAtual={nome:'Jornal Minas',cor:'#a51c30',logo:'',email:''}
const el=id=>document.getElementById(id)
const identidade=el('identidade')
document.querySelector('time').textContent=new Date().toLocaleDateString('pt-BR',{dateStyle:'full'})
function aplicarMarca(config){
  document.title=document.title.replace(marcaAtual.nome,()=>config.nome)
  marcaAtual=config
  const marca=document.querySelector('.marca')
  marca.textContent=config.nome
  if(config.logo){
    const img=new Image()
    img.alt=config.nome
    img.onload=()=>{if(config===marcaAtual) marca.replaceChildren(img)}
    img.src=config.logo
  }
  document.documentElement.style.setProperty('--cor',config.cor)
  if(identidade) for(const [campo,valor] of Object.entries(config)) identidade.elements.namedItem(campo).value=valor
  if(el('contato') && config.email){
    const link=document.createElement('a')
    link.href='mailto:'+config.email
    link.textContent=config.email
    el('contato').replaceChildren(link)
  }
}
fetch('jornal.json',{cache:'no-store'}).then(r=>r.json()).then(aplicarMarca).catch(()=>aplicarMarca(marcaAtual))
async function conferir(senha,config){
  try{
    const r=await fetch('/api/identidade',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({senha,config})})
    const dados=await r.json()
    if(!r.ok || !dados.ok){
      mostrarStatusAdmin(dados.erro || 'Acesso indisponível.','erro')
      return false
    }
    return true
  }catch{
    mostrarStatusAdmin('Não foi possível conectar ao servidor do jornal.','erro')
    return false
  }
}
if(identidade){
  identidade.onsubmit=async e=>{
    e.preventDefault()
    const config=Object.fromEntries(new FormData(identidade))
    config.nome=config.nome.trim()
    if(await conferir(obterSenhaAdmin(),config)){
      aplicarMarca(config)
      mostrarStatusAdmin('Alterações salvas. Aguarde a atualização do portal.','sucesso')
    }
  }
  const painel=el('admin-painel')
  const blocos=[...painel.querySelectorAll(':scope > section')]
  const menu=document.createElement('nav')
  menu.ariaLabel='Redação'
  painel.prepend(menu)
  const grupos=[[6],[0,1],[5],[4],[7]]
  const botoes=['Publicadas','Escrever notícia','Vagas publicadas','Escrever vaga','Personalizar'].map((nome,i)=>{
    const b=document.createElement('button')
    b.textContent=nome
    b.onclick=()=>abrir(i)
    menu.append(b)
    return b
  })
  menu.append(el('btn-sair-admin'))
  menu.after(el('admin-publicar-status'))
  for(const id of ['admin-login-status','admin-publicar-status']) el(id).setAttribute('role','status')
  function abrir(i){
    blocos.forEach((bloco,j)=>bloco.hidden=!grupos[i].includes(j))
    botoes.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
    if(i===1 || i===3){
      const form=el(i===1?'form-admin':'form-emprego-admin')
      form.closest('section').querySelector('h1').textContent=form.dataset.editandoId?'Editar '+(i===1?'notícia':'vaga'):botoes[i].textContent
    }
  }
  abrir(0)
  const previa=document.createElement('dialog')
  const fechar=document.createElement('button')
  fechar.textContent='Fechar prévia'
  fechar.onclick=()=>previa.close()
  previa.append(fechar,blocos[3])
  blocos[3].hidden=false
  document.body.append(previa)
  blocos.splice(3,1,document.createElement('div'))
  el('btn-copiar').hidden=true
  for(const box of painel.querySelectorAll('.admin-imagem-extra,.admin-video-extra')){
    const d=document.createElement('details')
    const resumo=document.createElement('summary')
    resumo.textContent=box.querySelector('h2').textContent
    box.querySelector('h2').remove()
    box.before(d)
    d.append(resumo,box)
  }
  painel.addEventListener('click',e=>{
    const b=e.target.closest('button')
    if(!b) return
    if(b.matches('.btn-editar-noticia-publicada,.btn-editar-emprego-publicado')){
      abrir(b.matches('.btn-editar-noticia-publicada')?1:3)
    }
    if(b.matches('#btn-preview,#btn-preview-emprego,.btn-preview-rascunho')){
      const alvo=el('admin-preview')
      const observer=new MutationObserver(()=>{previa.showModal();observer.disconnect()})
      observer.observe(alvo,{childList:true})
      setTimeout(()=>observer.disconnect(),500)
    }
  },true)
}
