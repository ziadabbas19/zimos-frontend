import { useState } from "react";
import {
  SOCIAL_LINK_KEYS,
  resolveGeneralStoreSettings,
  resolveStoreInfo,
  storeDesignSaveGeneral,
  storeDesignSaveStoreInfo,
  type GeneralStoreSettings,
  type SocialLinkKey,
  type StoreInfoSettings,
  type Workspace,
} from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import { socialLink } from "@/lib/socialLinks";
import { toWhatsAppNumber } from "@/lib/whatsapp";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { DataState } from "@/components/DataState";
import { Section } from "@/components/Section";
import { Field, TextField } from "@/components/Field";
import { Textarea } from "@/components/Textarea";
import { IconChat, IconInfo, IconShare } from "@/components/icons";
import { ReadOnlyNotice, SettingsFormFooter, ToggleRow } from "./SettingsFormFooter";
import { differs, useSettingsEditor } from "./useSettingsEditor";

const STRINGS = {
  en: {
    title: "Contact details",
    description: "How shoppers and ad platforms reach you. Your policies fill in the same details.",
    enabled: "Show store details in the store",
    enabledHint: "Your contact details, and the trust cards written in Policies. When off, neither shows.",
    hidden: "Shoppers don't see these yet: turn on «Show store details in the store».",
    email: "Store email",
    phone: "Store phone",
    address: "Company address",
    social: "Social links",
    socialDescription: "Shown in the store footer. Leave a field empty to hide that link.",
    socialPlaceholder: "Page name or link",
    socialWrong: "Write the page's link, or its name.",
    numberPlaceholder: "Number or a link",
    numberWrong: "Write a phone number, with its country code if it is not Egyptian.",
    facebook: "Facebook",
    instagram: "Instagram",
    tiktok: "TikTok",
    whatsapp: "WhatsApp",
    youtube: "YouTube",
    snapchat: "Snapchat",
    x: "X",
    whatsappButton: "Floating WhatsApp button",
    whatsappDescription: "A chat button pinned to the corner of every store page.",
    whatsappEnabled: "Show the button",
    whatsappPhone: "WhatsApp number",
    whatsappPhoneHint: "An Egyptian number as you dial it, for example 01012345678. Any other with its country code.",
    whatsappMissing: "Write the number the button opens.",
    whatsappMessage: "Opening message",
    whatsappMessageHint: "What the shopper's chat starts with. Optional.",
    saved: "Contact details saved.",
  },
  ar: {
    title: "بيانات التواصل",
    description: "كيف يصل إليك المشتري ومنصات الإعلانات. وتُملأ بها سياساتك أيضًا.",
    enabled: "إظهار بيانات المتجر في المتجر",
    enabledHint: "بيانات التواصل، وبطاقات الثقة المكتوبة في السياسات. عند الإيقاف لا يظهر أي منهما.",
    hidden: "لا يراها المشتري بعد: فعّل «إظهار بيانات المتجر في المتجر».",
    email: "بريد المتجر",
    phone: "هاتف المتجر",
    address: "عنوان الشركة",
    social: "روابط التواصل",
    socialDescription: "تظهر في فوتر المتجر. اترك الحقل فارغًا لإخفاء الرابط.",
    socialPlaceholder: "اسم الصفحة أو رابطها",
    socialWrong: "اكتب رابط الصفحة أو اسمها.",
    numberPlaceholder: "رقم أو رابط",
    numberWrong: "اكتب رقم هاتف، وبكود الدولة إن لم يكن مصريًا.",
    facebook: "فيسبوك",
    instagram: "إنستجرام",
    tiktok: "تيك توك",
    whatsapp: "واتساب",
    youtube: "يوتيوب",
    snapchat: "سناب شات",
    x: "إكس",
    whatsappButton: "زر واتساب العائم",
    whatsappDescription: "زر محادثة ثابت في ركن كل صفحات المتجر.",
    whatsappEnabled: "إظهار الزر",
    whatsappPhone: "رقم واتساب",
    whatsappPhoneHint: "الرقم المصري كما تطلبه، مثال 01012345678. وغيره بكود الدولة.",
    whatsappMissing: "اكتب الرقم الذي يفتحه الزر.",
    whatsappMessage: "رسالة البداية",
    whatsappMessageHint: "ما تبدأ به محادثة المشتري. اختياري.",
    saved: "تم حفظ بيانات التواصل.",
  },
} satisfies Messages;

interface ContactDraft {
  info: StoreInfoSettings;
  general: GeneralStoreSettings;
}

type FieldKey = SocialLinkKey | "button";
type Wrong = Partial<Record<FieldKey, "socialWrong" | "numberWrong" | "whatsappMissing">>;

/** What is written, field by field, before anything is sent: the API refuses the whole save for one bad link. */
function check({ general }: ContactDraft): Wrong {
  const wrong: Wrong = {};
  for (const key of SOCIAL_LINK_KEYS) {
    if (socialLink(key, general.social_links[key]) === null) wrong[key] = key === "whatsapp" ? "numberWrong" : "socialWrong";
  }
  const button = general.floating_whatsapp;
  if (button.enabled && !button.phone.trim()) wrong.button = "whatsappMissing";
  else if (button.enabled && !toWhatsAppNumber(button.phone)) wrong.button = "numberWrong";
  return wrong;
}

/** The links whole and the number as wa.me opens it; a half-written number of a button that is off is dropped. */
function tidy(general: GeneralStoreSettings): GeneralStoreSettings {
  return {
    ...general,
    social_links: Object.fromEntries(SOCIAL_LINK_KEYS.map((key) => [key, socialLink(key, general.social_links[key]) ?? ""])) as GeneralStoreSettings["social_links"],
    floating_whatsapp: { ...general.floating_whatsapp, phone: toWhatsAppNumber(general.floating_whatsapp.phone) ?? "" },
  };
}

/** Everything a shopper reaches the store by, in one place and one save. */
export function StoreInfoTab() {
  const t = useT(STRINGS);
  const workspaceId = useWorkspaceId();
  const editor = useSettingsEditor<ContactDraft>(
    (settings) => ({ info: resolveStoreInfo(settings.store_info), general: resolveGeneralStoreSettings(settings) }),
    async (draft, saved) => {
      // Two settings of the API's; only what changed is sent. Save is off while neither did.
      let workspace: Workspace | null = null;
      if (differs(draft.info, saved.info)) workspace = await storeDesignSaveStoreInfo(apiClient, workspaceId, draft.info);
      if (workspace === null || differs(draft.general, saved.general)) workspace = await storeDesignSaveGeneral(apiClient, workspaceId, tidy(draft.general));
      return workspace;
    },
    t.saved
  );
  const { draft, setDraft, editable, saving } = editor;
  const [wrong, setWrong] = useState<Wrong>({});
  const locked = !editable || saving;

  const setInfo = (patch: Partial<StoreInfoSettings>) => setDraft((prev) => ({ ...prev, info: { ...prev.info, ...patch } }));
  const clear = (key: FieldKey) => setWrong((prev) => ({ ...prev, [key]: undefined }));
  const setLink = (key: SocialLinkKey, value: string) => {
    clear(key);
    setDraft((prev) => ({ ...prev, general: { ...prev.general, social_links: { ...prev.general.social_links, [key]: value } } }));
  };
  const setButton = (patch: Partial<GeneralStoreSettings["floating_whatsapp"]>) => {
    clear("button");
    setDraft((prev) => ({ ...prev, general: { ...prev.general, floating_whatsapp: { ...prev.general.floating_whatsapp, ...patch } } }));
  };
  const errorOf = (key: FieldKey) => {
    const why = wrong[key];
    return why ? t[why] : undefined;
  };

  function save() {
    const found = check(draft);
    setWrong(found);
    if (Object.keys(found).length === 0) void editor.save();
  }

  const button = draft.general.floating_whatsapp;

  return (
    <DataState loading={!editor.ready} error={null}>
      <div className="space-y-5">
        <ReadOnlyNotice editable={editable} />

        <div className="grid gap-5 @4xl:grid-cols-2 @4xl:items-start">
          <Section title={t.title} icon={IconInfo} tone="blue" description={t.description} searchAnchor="store-contact">
            <div className="space-y-4">
              <ToggleRow label={t.enabled} hint={t.enabledHint} checked={draft.info.enabled} disabled={locked} onChange={(enabled) => setInfo({ enabled })} />
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label={t.phone} type="tel" dir="ltr" maxLength={32} value={draft.info.phone} disabled={locked} onChange={(e) => setInfo({ phone: e.target.value })} />
                <TextField label={t.email} type="email" dir="ltr" maxLength={200} value={draft.info.email} disabled={locked} onChange={(e) => setInfo({ email: e.target.value })} />
                <TextField label={t.address} className="sm:col-span-2" maxLength={300} value={draft.info.address} disabled={locked} onChange={(e) => setInfo({ address: e.target.value })} />
              </div>
              {/* Off is how a store starts: without this line a phone is saved and never seen, with nothing to say why. */}
              {!draft.info.enabled && Boolean(draft.info.phone || draft.info.email || draft.info.address) && <p className="text-sm text-warning">{t.hidden}</p>}
            </div>
          </Section>

          <Section title={t.whatsappButton} icon={IconChat} tone="green" description={t.whatsappDescription} searchAnchor="whatsapp-button">
            <div className="space-y-4">
              <ToggleRow label={t.whatsappEnabled} checked={button.enabled} disabled={locked} onChange={(enabled) => setButton({ enabled })} />
              {/* Its two fields only while the button shows: off, there is nothing to fill in. */}
              {button.enabled && (
                <>
                  <TextField
                    label={t.whatsappPhone}
                    hint={t.whatsappPhoneHint}
                    error={errorOf("button")}
                    type="tel"
                    dir="ltr"
                    maxLength={20}
                    value={button.phone}
                    disabled={locked}
                    onChange={(e) => setButton({ phone: e.target.value })}
                  />
                  <Field label={t.whatsappMessage} hint={t.whatsappMessageHint}>
                    {({ id }) => <Textarea id={id} rows={2} maxLength={300} disabled={locked} value={button.message} onChange={(e) => setButton({ message: e.target.value })} />}
                  </Field>
                </>
              )}
            </div>
          </Section>
        </div>

        <Section title={t.social} icon={IconShare} tone="violet" description={t.socialDescription} searchAnchor="social-links">
          <div className="grid gap-4 sm:grid-cols-2 @4xl:grid-cols-3">
            {SOCIAL_LINK_KEYS.map((key) => (
              <TextField
                key={key}
                label={t[key]}
                error={errorOf(key)}
                inputMode="url"
                dir="ltr"
                maxLength={500}
                placeholder={key === "whatsapp" ? t.numberPlaceholder : t.socialPlaceholder}
                value={draft.general.social_links[key]}
                disabled={locked}
                onChange={(e) => setLink(key, e.target.value)}
              />
            ))}
          </div>
        </Section>

        <SettingsFormFooter
          editable={editable}
          dirty={editor.dirty}
          saving={saving}
          error={editor.error}
          onSave={save}
          onReset={() => {
            setWrong({});
            editor.reset();
          }}
        />
      </div>
    </DataState>
  );
}
