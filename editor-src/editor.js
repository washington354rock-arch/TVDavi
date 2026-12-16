import { Editor } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import Highlight from '@tiptap/extension-highlight'
import TextAlign from '@tiptap/extension-text-align'
import { Color, TextStyle } from '@tiptap/extension-text-style'

for (const campo of document.querySelectorAll('.corpo-editor')) {
  const caixa = campo.parentElement
  const barra = caixa.querySelector('.toolbar-editor')
  const contador = caixa.querySelector('output')
  const rotulo = caixa.querySelector('strong').textContent
  const controles = []
  const editor = new Editor({
    element: caixa.querySelector('.folha'),
    extensions: [
      StarterKit.configure({heading:{levels:[2,3]},code:false,codeBlock:false,horizontalRule:false,
        link:{openOnClick:false,autolink:false,linkOnPaste:false}}),
      Highlight,TextStyle,Color,TextAlign.configure({types:['heading','paragraph']})
    ],
    editorProps:{attributes:{role:'textbox','aria-multiline':'true','aria-label':rotulo,spellcheck:'true',lang:'pt-BR'}},
    onUpdate: sincronizar,
    onTransaction:()=>controles.forEach(fn=>fn())
  })
  function sincronizar({editor:ed}){
    const doc = document.createElement('template')
    doc.innerHTML = ed.getHTML()
    const partes = Array.from(doc.content.children, bloco=>{
      if(bloco.tagName==='P' && /^\[(imagem|video):.*\]$/i.test(bloco.textContent.trim()))return bloco.textContent.trim()
      return bloco.outerHTML
    })
    const texto=ed.getText().trim()
    campo.value=texto ? partes.join('\n\n') : ''
    const total=texto ? texto.split(/\s+/).length : 0
    contador.textContent=total+' '+(total===1?'palavra':'palavras')+' · '+texto.length+' caracteres'
    if(texto) caixa.querySelector('.aviso-editor').hidden=true
  }
  campo.carregar=valor=>{
    const html=valor.split(/\n\s*\n/).map(t=>{
      const seguro=limparHtmlBasico(t)
      return ehBlocoHtmlConteudo(seguro)?seguro:'<p>'+seguro+'</p>'
    }).join('')
    editor.commands.setContent(html)
  }
  campo.inserir=texto=>editor.chain().focus().insertContent({type:'paragraph',content:[{type:'text',text:texto}]}).run()
  campo.addEventListener('invalid',e=>{
    e.preventDefault()
    caixa.querySelector('.aviso-editor').hidden=false
    if(campo.form.querySelector(':invalid')===campo) editor.commands.focus()
  })
  campo.form.addEventListener('reset',()=>queueMicrotask(()=>editor.commands.clearContent()))
  function botao(texto,nome,acao,ativo){
    const b=document.createElement('button')
    b.type='button'
    b.title=nome
    b.setAttribute('aria-label',nome)
    b.textContent=texto
    b.onmousedown=e=>e.preventDefault()
    b.onclick=()=>acao(editor.chain().focus())
    if(ativo) controles.push(()=>b.setAttribute('aria-pressed',String(ativo())))
    barra.append(b)
    return b
  }
  function menu(nome,opcoes,acao){
    const select=document.createElement('select')
    select.setAttribute('aria-label',nome)
    for(const [valor,texto] of Object.entries(opcoes))select.add(new Option(texto,valor))
    select.onchange=()=>acao(editor.chain().focus(),select.value)
    barra.append(select)
    return select
  }
  const estilo=menu('Estilo de texto',{0:'Parágrafo',2:'Subtítulo',3:'Intertítulo'},(c,n)=>n==='0'?c.setParagraph().run():c.setHeading({level:+n}).run())
  controles.push(()=>estilo.value=String(editor.getAttributes('heading').level||0))
  for(const [marca,letra,nome,comando] of [
    ['bold','N','Negrito (Ctrl+B)','toggleBold'],['italic','I','Itálico (Ctrl+I)','toggleItalic'],
    ['underline','S','Sublinhado (Ctrl+U)','toggleUnderline'],['strike','T','Tachado','toggleStrike'],
    ['highlight','Realçar','Marca-texto','toggleHighlight'],['blockquote','❝ Citação','Citação','toggleBlockquote'],
    ['bulletList','• Lista','Lista com marcadores','toggleBulletList'],['orderedList','1. Lista','Lista numerada','toggleOrderedList']
  ]) botao(letra,nome,c=>c[comando]().run(),()=>editor.isActive(marca)).className='fmt-'+marca
  const alinhamento=menu('Alinhamento',{left:'À esquerda',center:'Centralizado',right:'À direita',justify:'Justificado'},(c,a)=>c.setTextAlign(a).run())
  controles.push(()=>alinhamento.value=editor.getAttributes('paragraph').textAlign||editor.getAttributes('heading').textAlign||'left')
  const cor=menu('Cor do texto',{'':'Cor padrão','#c83232':'Vermelho','#2674cf':'Azul','#17814a':'Verde','#9546bd':'Roxo','#ae570b':'Laranja'},(c,v)=>v?c.setColor(v).run():c.unsetColor().run())
  controles.push(()=>{
    const valor=editor.getAttributes('textStyle').color
    const rgb=valor?.match(/^rgb\((\d+), (\d+), (\d+)\)$/)
    cor.value=rgb?'#'+rgb.slice(1).map(n=>(+n).toString(16).padStart(2,'0')).join(''):valor||''
    if(cor.selectedIndex<0)cor.value=''
  })
  botao('Link','Inserir ou editar link',c=>{
    const entrada=prompt('Endereço do link. Deixe em branco para remover.',editor.getAttributes('link').href||'')
    if(entrada===null)return
    if(!entrada.trim())return c.extendMarkRange('link').unsetLink().run()
    let href=entrada.trim()
    if(!/^[a-z][\w+.-]*:/i.test(href))href='https://'+href
    try{
      const url=new URL(href)
      if(!['http:','https:','mailto:'].includes(url.protocol))throw Error()
      href=url.href
    }catch{return alert('Use um endereço válido com https://, http:// ou mailto:')}
    if(editor.state.selection.empty&&!editor.isActive('link'))return c.insertContent({type:'text',text:href,marks:[{type:'link',attrs:{href}}]}).run()
    c.extendMarkRange('link').setLink({href}).run()
  },()=>editor.isActive('link'))
  botao('Limpar formato','Remover formatação',c=>c.unsetAllMarks().clearNodes().unsetTextAlign().run())
  botao('↶ Desfazer','Desfazer (Ctrl+Z)',c=>c.undo().run())
  botao('↷ Refazer','Refazer (Ctrl+Y)',c=>c.redo().run())
  controles.forEach(fn=>fn())
  sincronizar({editor})
}
