/** One workbench-tab image request limit shared by masters, views and revisions.
 * A geometry correction re-enters the same queue; preparation stays independent. */
export class ImageRequestQueue{
 private active=0;
 private waiting:(()=>void)[]=[];
 private paused=false;
 private resumeWaiters:(()=>void)[]=[];
 readonly limit:number;
 constructor(limit=2){if(!Number.isInteger(limit)||limit<1)throw Error('无效的图片并发上限');this.limit=limit;}
 async run<T>(work:()=>Promise<T>,onWaiting?:()=>void):Promise<T>{
  if(this.active>=this.limit){onWaiting?.();await new Promise<void>(resolve=>this.waiting.push(resolve));}else this.active++;
  try{while(this.paused)await new Promise<void>(resolve=>this.resumeWaiters.push(resolve));return await work();}finally{const next=this.waiting.shift();if(next)next();else this.active--;}
 }
 setPaused(value:boolean){this.paused=value;if(!value)for(const resume of this.resumeWaiters.splice(0))resume();}
 get pending(){return this.waiting.length;}
}
export const imageRequestQueue=new ImageRequestQueue(2);
