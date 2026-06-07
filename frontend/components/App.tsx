"use client";
import { useEffect, useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { parseEther, formatEther } from "viem";
import { ConnectButton } from "./ConnectButton";
const ADDR=(process.env.NEXT_PUBLIC_CONTRACT_ADDRESS||"0x0") as `0x${string}`;
const ABI=[
  {name:"createPayroll",type:"function",stateMutability:"payable",inputs:[{name:"name",type:"string"}],outputs:[]},
  {name:"deposit",type:"function",stateMutability:"payable",inputs:[{name:"id",type:"uint256"}],outputs:[]},
  {name:"addEmployee",type:"function",stateMutability:"nonpayable",inputs:[{name:"id",type:"uint256"},{name:"wallet",type:"address"},{name:"name",type:"string"},{name:"salary",type:"uint256"}],outputs:[]},
  {name:"payAll",type:"function",stateMutability:"nonpayable",inputs:[{name:"id",type:"uint256"}],outputs:[]},
  {name:"getPayroll",type:"function",stateMutability:"view",inputs:[{name:"id",type:"uint256"}],outputs:[{type:"tuple",components:[{name:"employer",type:"address"},{name:"name",type:"string"},{name:"totalBudget",type:"uint256"},{name:"paidOut",type:"uint256"},{name:"active",type:"bool"},{name:"createdAt",type:"uint256"}]}]},
  {name:"getEmployees",type:"function",stateMutability:"view",inputs:[{name:"id",type:"uint256"}],outputs:[{type:"tuple[]",components:[{name:"wallet",type:"address"},{name:"name",type:"string"},{name:"salary",type:"uint256"},{name:"lastPaid",type:"uint256"},{name:"active",type:"bool"}]}]},
  {name:"contractBalance",type:"function",stateMutability:"view",inputs:[],outputs:[{type:"uint256"}]},
  {name:"totalPayrolls",type:"function",stateMutability:"view",inputs:[],outputs:[{type:"uint256"}]},
] as const;
const fmt=(a:string)=>`${a.slice(0,6)}...${a.slice(-4)}`;
export default function App(){
  const {address,isConnected}=useAccount();
  const [viewId,setViewId]=useState("0");
  const [depAmt,setDepAmt]=useState("100");
  const [newEmp,setNewEmp]=useState({wallet:"",name:"",salary:"10"});
  const [payrollName,setPayrollName]=useState("");
  const [initDeposit,setInitDeposit]=useState("100");
  const {data:total,refetch:rTotal}=useReadContract({address:ADDR,abi:ABI,functionName:"totalPayrolls"});
  const {data:payroll,refetch:rPayroll}=useReadContract({address:ADDR,abi:ABI,functionName:"getPayroll",args:[BigInt(viewId||"0")]});
  const {data:employees,refetch:rEmps}=useReadContract({address:ADDR,abi:ABI,functionName:"getEmployees",args:[BigInt(viewId||"0")]});
  const {data:bal,refetch:rBal}=useReadContract({address:ADDR,abi:ABI,functionName:"contractBalance"});
  const {writeContract,data:txHash,isPending,reset}=useWriteContract();
  const {isSuccess,isLoading:isConfirming}=useWaitForTransactionReceipt({hash:txHash,query:{enabled:!!txHash}});
  useEffect(()=>{if(!isSuccess)return;rTotal();rPayroll();rEmps();rBal();reset();},[isSuccess]);// eslint-disable-line
  const busy=isPending||isConfirming;
  const isEmployer=address?.toLowerCase()===payroll?.employer.toLowerCase();
  const totalSalaries=employees?.filter(e=>e.active).reduce((a,e)=>a+e.salary,0n)??0n;
  const canPay=isEmployer&&(bal??0n)>=totalSalaries&&totalSalaries>0n;
  return(
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col">
      <header className="border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3"><span className="text-2xl">💰</span><span className="font-bold text-lg">Arc Salary</span><span className="text-xs bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 px-2 py-0.5 rounded-full">{total?.toString()??"0"} payrolls</span></div>
        <ConnectButton/>
      </header>
      <main className="flex-1 max-w-xl mx-auto w-full px-4 py-8 space-y-6">
        <div className="text-center"><h1 className="text-4xl font-extrabold bg-gradient-to-br from-yellow-400 to-amber-500 bg-clip-text text-transparent">Payroll 💰</h1><p className="text-gray-400 text-sm mt-1">Pay your team in USDC on Arc</p></div>
        {busy&&<div className="text-center text-sm text-yellow-400 bg-yellow-500/10 border border-yellow-500/20 rounded-xl py-3 animate-pulse">{isPending?"Confirm in wallet...":"Processing..."}</div>}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 space-y-3">
          <h3 className="font-semibold text-sm text-gray-400">Create New Payroll</h3>
          <div className="flex gap-2"><input value={payrollName} onChange={e=>setPayrollName(e.target.value)} placeholder="Company payroll..." className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-yellow-500"/><input value={initDeposit} onChange={e=>setInitDeposit(e.target.value)} type="number" placeholder="Initial USDC" className="w-28 bg-gray-800 border border-gray-700 rounded-xl px-3 py-2 text-sm focus:outline-none"/><button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"createPayroll",args:[payrollName],value:parseEther(initDeposit||"0")})} disabled={!isConnected||busy||!payrollName} className="px-4 py-2 bg-yellow-500 text-black font-bold rounded-xl hover:bg-yellow-400 disabled:opacity-40 text-sm">{busy?"...":"Create"}</button></div>
        </div>
        <div className="flex gap-2">
          <input value={viewId} onChange={e=>setViewId(e.target.value)} placeholder="Payroll ID" type="number" className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-yellow-500"/>
          <span className="text-gray-600 text-sm self-center">/ {total?Number(total)-1:0}</span>
        </div>
        {payroll&&<div className="space-y-4">
          <div className="bg-gray-900 border border-yellow-500/20 rounded-2xl p-5 space-y-3">
            <div className="flex justify-between items-start"><div><h3 className="font-bold">{payroll.name}</h3><p className="text-xs text-gray-500">by {fmt(payroll.employer)}</p></div><div className="text-right"><div className="font-bold text-yellow-400">{formatEther(bal??0n)} USDC</div><div className="text-xs text-gray-500">in contract</div></div></div>
            <div className="flex justify-between text-sm"><span className="text-gray-400">Total paid out</span><span className="text-gray-300">{formatEther(payroll.paidOut)} USDC</span></div>
            {isEmployer&&<div className="flex gap-2"><input value={depAmt} onChange={e=>setDepAmt(e.target.value)} type="number" className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-3 py-2 text-sm focus:outline-none"/><button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"deposit",args:[BigInt(viewId)],value:parseEther(depAmt||"0")})} disabled={busy} className="px-4 py-2 bg-gray-700 text-white font-semibold rounded-xl hover:bg-gray-600 disabled:opacity-40 text-sm">{busy?"...":"Deposit"}</button></div>}
          </div>
          {isEmployer&&<div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-semibold text-gray-400">Add Employee</h3>
            <input value={newEmp.wallet} onChange={e=>setNewEmp(n=>({...n,wallet:e.target.value}))} placeholder="Wallet address 0x..." className="w-full bg-gray-800 border border-gray-700 rounded-xl px-3 py-2 text-sm font-mono focus:outline-none focus:border-yellow-500"/>
            <div className="flex gap-2"><input value={newEmp.name} onChange={e=>setNewEmp(n=>({...n,name:e.target.value}))} placeholder="Name" className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-3 py-2 text-sm focus:outline-none"/><input value={newEmp.salary} onChange={e=>setNewEmp(n=>({...n,salary:e.target.value}))} type="number" placeholder="USDC/pay" className="w-24 bg-gray-800 border border-gray-700 rounded-xl px-3 py-2 text-sm focus:outline-none"/><button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"addEmployee",args:[BigInt(viewId),newEmp.wallet as `0x${string}`,newEmp.name,parseEther(newEmp.salary||"0")]})} disabled={busy||!newEmp.wallet||!newEmp.name} className="px-3 py-2 bg-yellow-500 text-black font-bold rounded-xl hover:bg-yellow-400 disabled:opacity-40 text-sm">{busy?"...":"Add"}</button></div>
          </div>}
          {employees&&employees.length>0&&<div className="space-y-2">
            <div className="flex justify-between items-center"><h2 className="text-xs text-gray-500 uppercase tracking-widest">Employees ({employees.length})</h2><span className="text-xs text-yellow-400">Total: {formatEther(totalSalaries)} USDC</span></div>
            {employees.map((e,i)=><div key={i} className="flex items-center gap-3 bg-gray-900 border border-gray-800 rounded-xl px-4 py-3"><div className="flex-1"><div className="font-semibold text-sm">{e.name}</div><div className="text-xs font-mono text-gray-500">{fmt(e.wallet)}</div></div><div className="text-right"><div className="font-bold text-yellow-400">{formatEther(e.salary)} USDC</div>{e.lastPaid>0n&&<div className="text-xs text-gray-600">Last paid: {new Date(Number(e.lastPaid)*1000).toLocaleDateString()}</div>}</div></div>)}
            {isEmployer&&<button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"payAll",args:[BigInt(viewId)]})} disabled={!canPay||busy} className="w-full py-3 bg-yellow-500 text-black font-bold rounded-xl hover:bg-yellow-400 disabled:opacity-40">{busy?"Paying...":canPay?"💸 Pay All Employees":"Insufficient Balance"}</button>}
          </div>}
        </div>}
      </main>
      <footer className="border-t border-gray-800 py-4 text-center text-gray-600 text-xs">Built on <a href="https://arc.network" target="_blank" rel="noopener noreferrer" className="text-yellow-400 hover:underline">Arc Network</a></footer>
    </div>
  );
}
