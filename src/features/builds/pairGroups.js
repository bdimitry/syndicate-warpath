// Group after filtering so a hidden publication cannot be selected.
export function pairGroups(rows) {
  const groups=new Map();
  for(const row of rows){
    const {unit,tasks,commander,adjutant}=row.data;
    const pair=[commander.officer,adjutant.officer].sort();
    const key=JSON.stringify([unit,tasks.primary,...pair]);
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(row);
  }
  return groups;
}
