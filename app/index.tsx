import WelcomeScreen from "@/components/WelcomeScreen";
import { useSession } from "@/contexts/session-context";
import { Redirect } from "expo-router";
import { StatusBar } from "expo-status-bar";

export default function Index() {
  const { user } = useSession();

  if (user) {
    return <Redirect href="/(tabs)/home" />;
  }

  return (
    <>
      <StatusBar style="light" />
      <WelcomeScreen />
    </>
  );
}
