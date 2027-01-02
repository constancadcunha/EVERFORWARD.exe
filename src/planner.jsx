import React from 'react';
import { addDays } from './dates';
import { useDesk } from './desk';
import { useTab } from './components';
import { PlannerRoom } from './rooms';
import { Calendars,Day,Month,RemindersList,useFeeds,Week } from './calendar';
import { Agenda,Year } from './horizon';
import { Today } from './today';
import { TaskPage } from './tasklist';
import { InboxPage } from './tray';
import { Projects } from './projects';
import { FocusHall } from './focus';
import { useSub } from './page';
import { Ideal,Notes,Resets,Reviews } from './routines';

const pages={room:PlannerRoom,today:Today,day:Day,week:Week,month:Month,year:Year,agenda:Agenda,tasks:TaskPage,inbox:InboxPage,projects:Projects,focus:FocusHall,reviews:Reviews,ideal:Ideal,notes:Notes,reminders:RemindersList,calendars:Calendars,resets:Resets};
export function Planner() {
  const {selected,setPicked,today}=useDesk(),[tab,setTab]=useTab('planner'),month=(['agenda','today'].includes(tab)?today:selected).slice(0,7)+'-01',feeds=useFeeds(addDays(month,-8),addDays(month,tab==='agenda'?125:45)),[sub]=useSub('tasks'),Open=tab==='tasks'&&sub==='inbox'?InboxPage:pages[tab]||Today;
  return <div className={'workbench planner-'+tab}><Open key={tab} {...{selected,setPicked,feeds,go:setTab}}/></div>;
}
