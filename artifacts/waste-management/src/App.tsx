import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "next-themes";
import NotFound from "@/pages/not-found";
import { Layout } from "@/components/layout";

import Dashboard from "@/pages/dashboard";
import Bins from "@/pages/bins";
import BinDetail from "@/pages/bin-detail";
import Alerts from "@/pages/alerts";
import Routes from "@/pages/routes";
import MapPage from "@/pages/map";
import CollectPage from "@/pages/collect";
import { useBinStream } from "@/hooks/use-bin-stream";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 1000 * 60,
    }
  }
});

function Router() {
  useBinStream();
  return (
    <Switch>
      <Route path="/collect" component={CollectPage} />
      <Route>
        <Layout>
          <Switch>
            <Route path="/" component={Dashboard} />
            <Route path="/bins" component={Bins} />
            <Route path="/bins/:id" component={BinDetail} />
            <Route path="/alerts" component={Alerts} />
            <Route path="/routes" component={Routes} />
            <Route path="/map" component={MapPage} />
            <Route component={NotFound} />
          </Switch>
        </Layout>
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
      <QueryClientProvider client={queryClient}>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster theme="dark" position="top-right" />
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
