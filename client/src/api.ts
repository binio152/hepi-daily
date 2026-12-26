import type {User,Entry,EntryPatch,EntryInput,EntryPayload,Backup} from './model.ts';
export class ApiError extends Error{
 status:number;code:string;constructor(status:number,code:string,message:string){super(message);this.status=status;this.code=code;this.name='ApiError'}
}
export async function api<T>(path:string,options:RequestInit={}):Promise<T>{
 const headers=new Headers(options.headers);headers.set('Accept','application/json');if(options.body!==undefined)headers.set('Content-Type','application/json');
 let response:Response;try{response=await fetch('/api'+path,{...options,credentials:'include',cache:'no-store',headers})}catch{throw new ApiError(0,'network','Không thể kết nối. Kiểm tra mạng và thử lại.')}
 let data:unknown;if(response.status!==204){try{data=await response.json()}catch{throw new ApiError(response.status,'invalid_response','Máy chủ trả về dữ liệu không hợp lệ.')}}
 if(!response.ok){const err=data as {error?:{code?:string;message?:string};message?:string}|undefined;const code=err?.error?.code??'request_failed';throw new ApiError(response.status,code,err?.error?.message??err?.message??'Không thể thực hiện thao tác. Hãy thử lại.')}
 return data as T;
}
const body=(value:unknown)=>JSON.stringify(value),part=encodeURIComponent;
export const dailyApi={
 me:()=>api<{user:User|null}>('/auth/me'),
 auth:(mode:'register'|'login',username:string,password:string)=>api<{user:User}>('/auth/'+mode,{method:'POST',body:body({username,password})}),
 logout:()=>api<void>('/auth/logout',{method:'POST'}),
 load:()=>api<EntryPayload>('/entries'),
 create:(input:EntryInput)=>api<{entry:Entry}>('/entries',{method:'POST',body:body(input)}),
 update:(id:string,patch:EntryPatch,revision:number)=>api<{entry:Entry}>('/entries/'+part(id),{method:'PATCH',body:body({...patch,expectedRevision:revision})}),
 remove:(id:string,revision:number)=>api<void>('/entries/'+part(id),{method:'DELETE',body:body({expectedRevision:revision})}),
 attach:(id:string,attachment:{name:string;mime:string;data:string},revision:number)=>api<{entry:Entry}>('/entries/'+part(id)+'/attachments',{method:'POST',body:body({...attachment,expectedRevision:revision})}),
 detach:(id:string,attid:string,revision:number)=>api<{entry:Entry}>('/entries/'+part(id)+'/attachments/'+part(attid),{method:'DELETE',body:body({expectedRevision:revision})}),
 backup:()=>api<Backup>('/backup'),
 restoreBackup:(backup:Backup,conflictPolicy:'skip'|'reject')=>api<{imported:{entries:number;attachments:number};skipped:number;entries:Entry[]}>('/backup/import',{method:'POST',body:body({...backup,conflictPolicy})}),
};
export type DailyApi=Pick<typeof dailyApi,'load'|'update'>;
