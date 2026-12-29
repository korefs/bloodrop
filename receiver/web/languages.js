const messages = {
  'en': {
    language: 'Language',
    progress: 'Download progress',
    loading: 'Loading…',
    footer: 'Only accept files from people you trust. A P2P connection may reveal your IP address to other participants.',
    noLink: 'You need a link',
    receive: 'Receive file',
    receiving: 'Receiving file',
    received: 'File received',
    failed: 'Connection interrupted',
    start: 'Receive via P2P',
    cancel: 'Cancel',
    save: 'Save file',
    retry: 'Try again',
    missing: 'Ask the sender for the full Bloodrop link and open it in this browser.',
    waiting: 'This is a direct connection. The sender must keep Bloodrop open until the transfer finishes.',
    searching: 'Looking for the sender…',
    downloading: '{percent}% of {size}',
    done: 'Received {size}. Save the file before closing this page.',
    lost: 'Couldn’t receive the file. Check that the sender is still online and try again.',
    corrupt: 'The data doesn’t match the link. Ask the sender for a new link.',
    noRoom: 'Your browser couldn’t store the file. Free up space and try again.',
    unsupported: 'Unsupported browser',
    upgrade: 'Update your browser to receive the file.'
  },
  'pt-BR': {
    language: 'Idioma',
    progress: 'Progresso do download',
    loading: 'Carregando…',
    footer: 'Só aceite arquivos de quem você conhece. A conexão P2P pode expor seu IP aos participantes.',
    noLink: 'Você precisa de um link',
    receive: 'Receber arquivo',
    receiving: 'Recebendo arquivo',
    received: 'Arquivo recebido',
    failed: 'Conexão interrompida',
    start: 'Receber via P2P',
    cancel: 'Cancelar',
    save: 'Salvar arquivo',
    retry: 'Tentar novamente',
    missing: 'Peça ao remetente o link completo gerado pelo Bloodrop e abra-o neste navegador.',
    waiting: 'A conexão é direta. O remetente precisa manter o Bloodrop aberto até o fim da transferência.',
    searching: 'Procurando o remetente…',
    downloading: '{percent}% de {size}',
    done: '{size} recebidos. Salve o arquivo antes de fechar esta página.',
    lost: 'Não foi possível receber o arquivo. Verifique se o remetente ainda está online e tente novamente.',
    corrupt: 'Os dados recebidos não conferem com o link. Peça um link novo ao remetente.',
    noRoom: 'O navegador não conseguiu guardar o arquivo. Libere espaço e tente novamente.',
    unsupported: 'Navegador sem suporte',
    upgrade: 'Atualize o navegador para receber o arquivo.'
  },
  'es': {
    language: 'Idioma',
    progress: 'Progreso de la descarga',
    loading: 'Cargando…',
    footer: 'Acepta archivos solo de personas de confianza. La conexión P2P puede revelar tu dirección IP a otros participantes.',
    noLink: 'Necesitas un enlace',
    receive: 'Recibir archivo',
    receiving: 'Recibiendo archivo',
    received: 'Archivo recibido',
    failed: 'Conexión interrumpida',
    start: 'Recibir por P2P',
    cancel: 'Cancelar',
    save: 'Guardar archivo',
    retry: 'Volver a intentar',
    missing: 'Pide al remitente el enlace completo de Bloodrop y ábrelo en este navegador.',
    waiting: 'La conexión es directa. El remitente debe mantener Bloodrop abierto hasta que termine la transferencia.',
    searching: 'Buscando al remitente…',
    downloading: '{percent}% de {size}',
    done: 'Se han recibido {size}. Guarda el archivo antes de cerrar esta página.',
    lost: 'No se pudo recibir el archivo. Comprueba que el remitente siga en línea y vuelve a intentarlo.',
    corrupt: 'Los datos recibidos no coinciden con el enlace. Pide uno nuevo al remitente.',
    noRoom: 'El navegador no pudo guardar el archivo. Libera espacio y vuelve a intentarlo.',
    unsupported: 'Navegador no compatible',
    upgrade: 'Actualiza el navegador para recibir el archivo.'
  },
  'zh-CN': {
    language: '语言',
    progress: '下载进度',
    loading: '加载中…',
    footer: '请只接收来自可信用户的文件。P2P 连接可能会向其他参与者透露你的 IP 地址。',
    noLink: '需要文件链接',
    receive: '接收文件',
    receiving: '正在接收文件',
    received: '文件已接收',
    failed: '连接中断',
    start: '通过 P2P 接收',
    cancel: '取消',
    save: '保存文件',
    retry: '重试',
    missing: '请向发送方索取完整的 Bloodrop 链接，并在此浏览器中打开。',
    waiting: '这是直连传输。传输完成前，发送方必须保持 Bloodrop 运行。',
    searching: '正在查找发送方…',
    downloading: '已接收 {percent}%，共 {size}',
    done: '已接收 {size}。关闭页面前请保存文件。',
    lost: '无法接收文件。请确认发送方仍在线，然后重试。',
    corrupt: '收到的数据与链接不符。请向发送方索取新链接。',
    noRoom: '浏览器无法存储文件。请释放空间后重试。',
    unsupported: '浏览器不受支持',
    upgrade: '请更新浏览器以接收文件。'
  }
}

export function preferredLanguage(tags) {
  for (const tag of tags) {
    const base = tag.toLowerCase().split('-')[0]
    const match = Object.keys(messages).find(key => key.split('-')[0] === base)
    if (match) return match
  }
  return 'en'
}

export function localize(language, { title, button, message, percent, bytes, speed }) {
  const t = messages[language]
  const number = new Intl.NumberFormat(language, { maximumFractionDigits: 1 })
  function size(value) {
    let unit = 0
    while (value >= 1024 && unit < 4) { value /= 1024; unit++ }
    return number.format(value) + ' ' + ['B', 'KB', 'MB', 'GB', 'TB'][unit]
  }
  let detail = t[message]
  if (message === 'done' || message === 'downloading') {
    detail = detail.replace('{percent}', percent).replace('{size}', size(bytes))
    if (message === 'downloading' && speed) detail += ' · ' + size(speed) + '/s'
  }
  return { language: t.language, progress: t.progress, footer: t.footer, title: t[title], button: t[button] || '', detail }
}
