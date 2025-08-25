import {useRoutes} from 'react-router-dom';

//Layouts 
import LogoOnlyLayout from './layouts/LogoOnlyLayout';

//configfile import 
import configData from "./config.json"

//Pages 
import Login from './components/login';
import Register from './components/register'
import Page404 from './components/Page404';
import DashboardLayout from './layouts/dashboard';
import Profile from './components/profile';
import PageUserDeleted from './components/profile/PageUserDeleted';
import Group from './components/groups';
import CreateGroup from './components/groups/createGroup';
import ViewGroup from './components/groups/viewGroup';
import AddExpense from './components/expense/addExpense';
import Dashboard from './components/dashboard';
import { ViewExpense } from './components/expense/viewExpense';
import EditExpense from './components/expense/editExpense';
import { EditGroup } from './components/groups/editGroup';
import About from './components/about';
import NotificationsPage from './components/notifications';

export default function Router() {
  return useRoutes([
    {
      path: configData.DASHBOARD_HOME_URL,
      element: <DashboardLayout />,
      children: [
        {path: 'app',
        element: <Dashboard/>},
        {path: 'crateGroup',
        element: <CreateGroup/>},
        {path: 'addExpense/:groupId',
        element: <AddExpense/>},
        {path: 'editExpense/:expenseId',
          element: <EditExpense/>},
        {path: 'viewExpense/:expenseId',
          element: <ViewExpense/>},
        {path: 'groups',
          element: <Group/>},
        {path: 'groups/view/:groupId',
          element: <ViewGroup/>},
        {path: 'groups/edit/:groupId',
          element: <EditGroup/>},
        {path: 'notifications',
          element: <NotificationsPage/>},
        // {path:configData.ABOUT_URL,
        //   element: <About/>},
        {path: 'userProfile',
          element: <Profile/>}
      ]
    },
    {
        path: configData.LOGIN_URL,
        element: <LogoOnlyLayout />,
        children: [
            {path: '', element: <Login/>},
            {path: 'register', element: <Register/> },
            {path: 'userProfile/confirmDelete', element: <PageUserDeleted/>},
            {path: 'about',element: <About/>}
        ]
    },
    {path: '*', element: <Page404/>}
  ])
}