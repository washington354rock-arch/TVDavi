module.exports = async (req,res)=>{
  if(req.method!=='POST') return res.status(405).end()
  const {ADMIN_PASSWORD,GITHUB_REPO,GITHUB_TOKEN,GITHUB_BRANCH:branch='main'}=process.env
  const {senha,config}=req.body||{}
  if(!ADMIN_PASSWORD || senha!==ADMIN_PASSWORD) return res.status(401).json({erro:'Senha inválida.'})
  if(!config) return res.json({ok:true})
  const {nome,cor,logo,email}=config
  if(![nome,cor,logo,email].every(x=>typeof x==='string') || !nome.trim() || nome.length>60 ||
    !/^#[a-f0-9]{6}$/i.test(cor) || (logo && !/^(https:\/\/|img\/)[^\s]+$/.test(logo)) ||
    (email && !/^[^\s@?#]+@[^\s@?#]+\.[^\s@?#]+$/.test(email))) return res.status(400).json({erro:'Confira o nome, a cor, o logotipo e o e-mail.'})
  const url='https://api.github.com/repos/'+GITHUB_REPO+'/contents/jornal.json'
  const headers={Authorization:'Bearer '+GITHUB_TOKEN,'Content-Type':'application/json'}
  try{
    const atual=await fetch(url+'?ref='+encodeURIComponent(branch),{headers})
    if(!atual.ok) throw Error()
    const {sha}=await atual.json()
    const content=Buffer.from(JSON.stringify({nome,cor,logo,email},null,2)).toString('base64')
    const salvo=await fetch(url,{method:'PUT',headers,body:JSON.stringify({message:'Atualiza identidade do jornal',sha,branch,content})})
    if(!salvo.ok) throw Error()
    return res.json({ok:true})
  }catch{
    return res.status(502).json({erro:'Não foi possível salvar no GitHub. Confira a configuração e tente novamente.'})
  }
}
