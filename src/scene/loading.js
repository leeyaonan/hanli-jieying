import {TextureLoader} from 'three'

// Keep the original exception for DevTools. Only display known asset names
// and instructions, never server responses, full URLs or data URIs.
export class LoadError extends Error {
  constructor(code,message,cause){
    super(message,{cause})
    this.name='LoadError'
    this.code=code
  }
}

export async function loadTexture(url,name){
  try{
    return await new TextureLoader().loadAsync(url)
  }catch(cause){
    throw new LoadError('TEXTURE',name+'贴图加载失败',cause)
  }
}
