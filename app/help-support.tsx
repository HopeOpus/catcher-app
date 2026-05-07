import { useThemedColors } from "@/hooks/useThemedColors";
import {
  formatApproxPlanPriceFromNgnKobo,
  MONTHLY_PROPERTY_PLAN_PRICE_NGN_KOBO,
  YEARLY_PROPERTY_PLAN_PRICE_NGN_KOBO,
} from "@/lib/checkout-artifacts";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React from "react";
import {
  Alert,
  Linking,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

const SUPPORT_EMAIL = "contact@catchersecurities.com";
const WHATSAPP_NUMBER = "09135819955";
const WEBSITE_URL = "https://www.catchersecurities.com";
const WEBSITE_LABEL = "www.catchersecurities.com";

const HelpSupportScreen = () => {
  const { theme, colors } = useThemedColors();
  const monthlyDisplay = formatApproxPlanPriceFromNgnKobo(
    MONTHLY_PROPERTY_PLAN_PRICE_NGN_KOBO,
  );
  const yearlyDisplay = formatApproxPlanPriceFromNgnKobo(
    YEARLY_PROPERTY_PLAN_PRICE_NGN_KOBO,
  );

  const openEmail = async () => {
    try {
      const url = `mailto:${SUPPORT_EMAIL}?subject=Support%20Request&body=Hi%20Catcher%20Support%2C%0A%0A`;
      const canOpen = await Linking.canOpenURL(url);
      if (canOpen) {
        await Linking.openURL(url);
      } else {
        Alert.alert(
          "Email Not Available",
          `Please email us at ${SUPPORT_EMAIL}`,
        );
      }
    } catch {
      Alert.alert("Error", "Unable to open email client");
    }
  };

  const openWhatsApp = async () => {
    try {
      const formattedNumber = "234" + WHATSAPP_NUMBER.slice(1);
      const url = `whatsapp://send?phone=${formattedNumber}&text=Hello%2C%20I%20need%20help%20with%20Catcher%20app`;
      const canOpen = await Linking.canOpenURL(url);
      if (canOpen) {
        await Linking.openURL(url);
      } else {
        const webUrl = `https://wa.me/${formattedNumber}?text=Hello%2C%20I%20need%20help%20with%20Catcher%20app`;
        await Linking.openURL(webUrl);
      }
    } catch {
      Alert.alert(
        "WhatsApp Not Available",
        `Please message us on WhatsApp: ${WHATSAPP_NUMBER}`,
      );
    }
  };

  const openWebsite = async () => {
    try {
      await Linking.openURL(WEBSITE_URL);
    } catch {
      Alert.alert("Error", "Unable to open website");
    }
  };

  const ContactCard = ({
    icon,
    iconColor,
    title,
    subtitle,
    value,
    onPress,
    delay = 0,
  }: {
    icon: keyof typeof Ionicons.glyphMap;
    iconColor: string;
    title: string;
    subtitle: string;
    value: string;
    onPress: () => void;
    delay?: number;
  }) => (
    <Animated.View entering={FadeInDown.delay(delay).springify()}>
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.7}
        className="rounded-2xl border border-border/40 bg-card/80 p-5 mb-4"
      >
        <View className="flex-row items-center">
          <View
            className="w-12 h-12 rounded-xl items-center justify-center mr-4"
            style={{ backgroundColor: `${iconColor}15` }}
          >
            <Ionicons name={icon} size={24} color={iconColor} />
          </View>
          <View className="flex-1">
            <Text className="text-base font-semibold text-foreground">
              {title}
            </Text>
            <Text className="text-xs text-muted-foreground mt-0.5">
              {subtitle}
            </Text>
            <Text className="text-sm font-medium text-primary mt-1">
              {value}
            </Text>
          </View>
          <Ionicons
            name="chevron-forward"
            size={20}
            color={colors.mutedForeground}
          />
        </View>
      </TouchableOpacity>
    </Animated.View>
  );

  return (
    <SafeAreaView className={`flex-1 ${theme} bg-background`}>
      <Animated.View
        entering={FadeIn.delay(100)}
        className="flex-row items-center px-6 py-4 border-b border-border/30"
      >
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 rounded-full bg-muted/30 items-center justify-center mr-4"
        >
          <Ionicons name="arrow-back" size={20} color={colors.foreground} />
        </TouchableOpacity>
        <Text className="text-xl font-semibold text-foreground">
          Help & Support
        </Text>
      </Animated.View>

      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <View className="px-6 py-6">
          <Animated.View
            entering={FadeInDown.delay(200).springify()}
            className="mb-8 overflow-hidden rounded-3xl"
          >
            <LinearGradient
              colors={
                theme === "dark"
                  ? ["rgba(99, 102, 241, 0.15)", "rgba(139, 92, 246, 0.1)"]
                  : ["rgba(99, 102, 241, 0.1)", "rgba(139, 92, 246, 0.05)"]
              }
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              className="p-6"
              style={{ padding: 24 }}
            >
              <View className="items-center">
                <View className="w-16 h-16 rounded-full bg-primary/20 items-center justify-center mb-4">
                  <Ionicons
                    name="headset-outline"
                    size={32}
                    color={colors.primary}
                  />
                </View>
                <Text className="text-xl font-bold text-foreground text-center mb-2">
                  We`re Here to Help
                </Text>
                <Text className="text-sm text-muted-foreground text-center leading-5">
                  Have questions or need assistance? Our support team is ready
                  to help you.
                </Text>
              </View>
            </LinearGradient>
          </Animated.View>

          <Animated.View entering={FadeIn.delay(300)}>
            <Text className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">
              Contact Us
            </Text>
          </Animated.View>

          <ContactCard
            icon="mail-outline"
            iconColor="#6366f1"
            title="Email Support"
            subtitle="Get help via email"
            value={SUPPORT_EMAIL}
            onPress={openEmail}
            delay={350}
          />

          <ContactCard
            icon="logo-whatsapp"
            iconColor="#25D366"
            title="WhatsApp"
            subtitle="Chat with us directly"
            value={WHATSAPP_NUMBER}
            onPress={openWhatsApp}
            delay={400}
          />

          <ContactCard
            icon="globe-outline"
            iconColor="#3b82f6"
            title="Website"
            subtitle="Visit our website"
            value={WEBSITE_LABEL}
            onPress={openWebsite}
            delay={450}
          />

          <Animated.View entering={FadeIn.delay(500)} className="mt-6">
            <Text className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">
              Quick Help
            </Text>
          </Animated.View>

          <Animated.View
            entering={FadeInDown.delay(550).springify()}
            className="rounded-2xl border border-border/40 bg-card/80 overflow-hidden"
          >
            <FAQItem
              question="How do I register an item?"
              answer="Tap the + button on the home screen, fill in the item details including serial number, and complete the payment to register your item."
            />
            <View className="h-px bg-border/30" />
            <FAQItem
              question="How do I verify an item?"
              answer="Go to the Search tab, enter the serial number or item name, and view the ownership details and status."
            />
            <View className="h-px bg-border/30" />
            <FAQItem
              question="What are the current registration plans?"
              answer={`You get one free item upload. After that, plans are charged per item: ${monthlyDisplay} monthly or ${yearlyDisplay} yearly. Checkout is settled in naira at the point of payment.`}
            />
            <View className="h-px bg-border/30" />
            <FAQItem
              question="Can I transfer ownership?"
              answer="Yes! Contact our support team with proof of sale or transfer, and we`ll help update the ownership records."
            />
          </Animated.View>

          <Animated.View
            entering={FadeInDown.delay(600).springify()}
            className="mt-6 rounded-xl bg-muted/20 border border-border/30 p-4 flex-row"
          >
            <Ionicons
              name="time-outline"
              size={20}
              color={colors.mutedForeground}
            />
            <View className="ml-3 flex-1">
              <Text className="text-sm font-medium text-foreground">
                Response Time
              </Text>
              <Text className="text-xs text-muted-foreground mt-1">
                We typically respond within 24 hours during business days. For
                urgent matters, use WhatsApp for faster response.
              </Text>
            </View>
          </Animated.View>

          <Animated.View
            entering={FadeIn.delay(700)}
            className="mt-8 items-center"
          >
            <Text className="text-xs text-muted-foreground">
              Catcher App v1.0.0
            </Text>
          </Animated.View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const FAQItem = ({
  question,
  answer,
}: {
  question: string;
  answer: string;
}) => {
  const [expanded, setExpanded] = React.useState(false);
  const { colors } = useThemedColors();

  return (
    <TouchableOpacity
      onPress={() => setExpanded(!expanded)}
      activeOpacity={0.7}
      className="p-4"
    >
      <View className="flex-row items-center justify-between">
        <Text className="text-sm font-medium text-foreground flex-1 pr-4">
          {question}
        </Text>
        <Ionicons
          name={expanded ? "chevron-up" : "chevron-down"}
          size={18}
          color={colors.mutedForeground}
        />
      </View>
      {expanded && (
        <Text className="text-xs text-muted-foreground mt-2 leading-5">
          {answer}
        </Text>
      )}
    </TouchableOpacity>
  );
};

export default HelpSupportScreen;
