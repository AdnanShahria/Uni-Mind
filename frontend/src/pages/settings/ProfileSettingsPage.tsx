import { useState, useEffect, useRef } from 'react';
import {
  Save,
  Plus,
  X,
  User as UserIcon,
  Link,
  Twitter,
  Github,
  Linkedin,
  BookOpen,
  Camera,
} from 'lucide-react';
import { turso } from '../../utils/tursoClient';
import { uploadImageToImgbb, fileToBase64 } from '../../utils/imgbbUpload';
import { SettingsPageLayout } from '../../components/settings/SettingsPageLayout';
import { CustomSelect } from '../../components/CustomSelect';
import { SlidingTabs } from '../../components/libraries/transitions/SlidingTabs';

const TagInput = ({
  label,
  tags,
  placeholder,
  onAdd,
  onRemove,
}: {
  label: string;
  tags: string[];
  placeholder: string;
  onAdd: (v: string) => void;
  onRemove: (v: string) => void;
}) => {
  const [input, setInput] = useState('');
  const add = () => {
    if (input.trim() && !tags.includes(input.trim())) {
      onAdd(input.trim());
      setInput('');
    }
  };
  return (
    <div>
      <label className="block text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-2">
        {label}
      </label>
      <div className="flex flex-wrap gap-1.5 mb-2">
        {tags.map((tag, i) => (
          <span
            key={i}
            className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-[var(--surface-2)] text-[var(--text-primary)] border border-[var(--border-subtle)]"
          >
            {tag}
            <button
              type="button"
              onClick={() => onRemove(tag)}
              className="text-[var(--text-muted)] hover:text-rose-500 transition-colors"
              aria-label={`Remove ${tag}`}
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), add())}
          placeholder={placeholder}
          className="flex-1 bg-[var(--surface-2)] border border-[var(--border-subtle)] focus:border-primary/50 rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-colors"
        />
        <button
          type="button"
          onClick={add}
          aria-label={`Add ${label}`}
          className="p-2.5 bg-primary/10 hover:bg-primary/15 text-primary rounded-xl transition-colors border border-primary/25"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export const ProfileSettingsPage = () => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [name, setName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [bio, setBio] = useState('');
  const [relationshipStatus, setRelationshipStatus] = useState('');
  const [graduations, setGraduations] = useState<string[]>([]);
  const [skills, setSkills] = useState<string[]>([]);
  const [interests, setInterests] = useState<string[]>([]);
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [socialLinks, setSocialLinks] = useState({
    twitter: '',
    linkedin: '',
    github: '',
    researchgate: '',
  });

  const [isEditingAcademic, setIsEditingAcademic] = useState(false);
  const [regForm, setRegForm] = useState({
    institution: '',
    major: '',
    session: '',
    role: 'Undergraduate',
  });

  const [customUniversities, setCustomUniversities] = useState<{ value: string; isCustom: boolean }[]>([]);
  const [customMajors, setCustomMajors] = useState<{ value: string; isCustom: boolean }[]>([]);
  const [customSessions, setCustomSessions] = useState<{ value: string; isCustom: boolean }[]>([]);
  const [customRoles, setCustomRoles] = useState<{ value: string; isCustom: boolean }[]>([]);

  const [isSaving, setIsSaving] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [activeTab, setActiveTab] = useState<'basic' | 'academic' | 'social'>('basic');

  const institutionOptions = customUniversities
    .map((item) => {
      const uni = item.value;
      const hasLocation = uni.includes(' | Location: ');
      const labelName = hasLocation ? uni.split(' | Location: ')[0] : uni;
      const subtitleVal = hasLocation ? uni.split(' | Location: ')[1] : undefined;
      return { value: uni, label: labelName, subtitle: subtitleVal, isCustom: item.isCustom };
    })
    .sort((a, b) => a.label.localeCompare(b.label))
    .concat({ value: 'unlisted', label: "Can't find your institution? Add new", isAction: true } as any);

  const majorOptions = customMajors
    .map((item) => ({ value: item.value, label: item.value, isCustom: item.isCustom }))
    .sort((a, b) => a.label.localeCompare(b.label))
    .concat({ value: 'unlisted', label: "Can't find your Field/Major? Add custom", isAction: true } as any);

  const sessionOptions = customSessions
    .map((item) => ({ value: item.value, label: item.value, isCustom: item.isCustom }))
    .sort((a, b) => a.label.localeCompare(b.label))
    .concat({ value: 'unlisted', label: "Can't find your Session? Add custom", isAction: true } as any);

  const roleOptions = customRoles
    .map((item) => {
      const rl = item.value;
      return {
        value: rl,
        label:
          rl === 'Undergraduate'
            ? 'Undergraduate Student'
            : rl === 'Graduate / PhD'
            ? 'Graduate / PhD Candidate'
            : rl === 'Researcher'
            ? 'Academic Researcher'
            : rl === 'Professor'
            ? 'Professor / Mentor'
            : rl === 'Other'
            ? 'Other Academic Expert'
            : rl,
        isCustom: item.isCustom,
      };
    })
    .sort((a, b) => a.label.localeCompare(b.label))
    .concat({ value: 'unlisted', label: "Can't find your Role? Add custom", isAction: true } as any);

  useEffect(() => {
    const fetchProfile = async () => {
      const {
        data: { user },
      } = await turso.auth.getUser();
      if (user) {
        setCurrentUser(user);
        const { data } = await turso.from('users').select('*').eq('id', user.id).single();
        if (data) {
          setName(data.name || user.user_metadata?.name || '');
          setAvatarUrl(data.avatar_url || '');
          setBio(data.bio || '');
          setRelationshipStatus(data.relationship_status || '');
          const parseJSON = (str: any, fallback: any) => {
            if (!str) return fallback;
            if (typeof str === 'string') {
              try {
                return JSON.parse(str);
              } catch {
                return fallback;
              }
            }
            return str;
          };

          setGraduations(parseJSON(data.graduations, []));
          setSkills(parseJSON(data.skills, []));
          setInterests(parseJSON(data.interests, []));
          setWebsiteUrl(data.website_url || '');
          setSocialLinks({
            twitter: '',
            linkedin: '',
            github: '',
            researchgate: '',
            ...parseJSON(data.social_links, {}),
          });

          setRegForm({
            institution: data.institution || user.user_metadata?.institution || '',
            major: data.major || user.user_metadata?.major || '',
            session: data.session || user.user_metadata?.session || '',
            role: data.role || user.user_metadata?.role || 'Undergraduate',
          });
        }
      }
    };

    const fetchApprovedMetadata = async () => {
      try {
        const { data, error } = await turso.from('metadata_approved').select();
        if (!error && data) {
          setCustomUniversities(data.institutions || []);
          setCustomMajors(data.majors || []);
          setCustomSessions(data.sessions || []);
          setCustomRoles(data.roles || []);
        }
      } catch (err) {
        console.error('Error loading approved metadata:', err);
      }
    };

    fetchProfile();
    fetchApprovedMetadata();
  }, []);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentUser) return;

    setIsSaving(true);
    setStatus({ type: 'success', msg: 'Uploading image...' });

    try {
      const imgName = `avatar-${currentUser.id}-${Date.now()}`;
      const result = await uploadImageToImgbb(file, imgName);

      if (result.success && result.url) {
        setAvatarUrl(result.url);
        setStatus({ type: 'success', msg: 'Avatar uploaded successfully!' });
        setTimeout(() => setStatus(null), 3000);
      } else {
        console.warn('IMGBB upload failed, using base64 fallback:', result.error);
        const base64 = await fileToBase64(file);
        setAvatarUrl(base64);
        setStatus(null);
      }
    } catch (err) {
      console.error(err);
      setStatus({ type: 'error', msg: 'Failed to process image.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSave = async () => {
    if (!currentUser) return;
    setIsSaving(true);
    setStatus(null);

    const { error } = await turso
      .from('users')
      .update({
        name,
        avatar_url: avatarUrl,
        bio,
        relationship_status: relationshipStatus,
        institution: regForm.institution,
        major: regForm.major,
        session: regForm.session,
        role: regForm.role,
        graduations: JSON.stringify(graduations),
        skills: JSON.stringify(skills),
        interests: JSON.stringify(interests),
        website_url: websiteUrl,
        social_links: JSON.stringify(socialLinks),
      })
      .eq('id', currentUser.id);

    await turso.auth.updateUser({ data: { name } });

    setIsSaving(false);
    if (!error) {
      window.dispatchEvent(new Event('profile-updated'));
      setStatus({ type: 'success', msg: 'Profile updated successfully!' });
      setTimeout(() => setStatus(null), 3000);
    } else {
      setStatus({ type: 'error', msg: error.message });
    }
  };

  return (
    <SettingsPageLayout
      title="Profile Information"
      icon={<UserIcon className="w-5 h-5 text-primary" />}
    >
      <div className="max-w-2xl space-y-5">
        <SlidingTabs<'basic' | 'academic' | 'social'>
          activeTab={activeTab}
          onChange={setActiveTab}
          tabs={[
            { id: 'basic', label: 'Basic Info' },
            { id: 'academic', label: 'Academic' },
            { id: 'social', label: 'Social Links' },
          ]}
        />

        <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6 md:p-7">
          <div className="space-y-6">
            {activeTab === 'basic' && (
              <>
                <div className="flex flex-col sm:flex-row gap-5 items-start sm:items-center pb-6 border-b border-[var(--border-subtle)]">
                  <button
                    type="button"
                    className="relative group shrink-0 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      ref={fileInputRef}
                      onChange={handleFileChange}
                    />
                    <div className="w-20 h-20 rounded-full overflow-hidden bg-[var(--surface-2)] border border-[var(--border-strong)] flex items-center justify-center">
                      {avatarUrl ? (
                        <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                      ) : (
                        <UserIcon className="w-8 h-8 text-[var(--text-muted)]" />
                      )}
                    </div>
                    <div className="absolute inset-0 bg-black/50 rounded-full opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                      <Camera className="w-5 h-5 text-white" />
                    </div>
                  </button>
                  <div className="flex-1">
                    <label className="block text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-2">
                      Profile Picture
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary/10 hover:bg-primary/15 border border-primary/25 rounded-xl text-xs font-semibold text-primary transition-colors"
                      >
                        <Camera className="w-3.5 h-3.5" /> Upload Image
                      </button>
                      {avatarUrl && (
                        <button
                          type="button"
                          onClick={() => setAvatarUrl('')}
                          className="px-4 py-2 bg-[var(--surface-2)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] text-xs font-medium rounded-xl transition-colors"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-2">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-[var(--surface-2)] border border-[var(--border-subtle)] focus:border-primary/50 rounded-xl px-4 py-2.5 text-sm text-[var(--text-primary)] outline-none transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-2">
                    Bio / Research Focus
                  </label>
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    rows={4}
                    className="w-full bg-[var(--surface-2)] border border-[var(--border-subtle)] focus:border-primary/50 rounded-xl px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-colors min-h-[100px] resize-none"
                    placeholder="Tell others about your research focus and goals..."
                  />
                  <p className="text-[11px] text-[var(--text-muted)] mt-1 tabular-nums">
                    {bio.length}/500 characters
                  </p>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-2">
                    Collaboration Status
                  </label>
                  <select
                    value={relationshipStatus}
                    onChange={(e) => setRelationshipStatus(e.target.value)}
                    className="w-full bg-[var(--surface-2)] border border-[var(--border-subtle)] focus:border-primary/50 rounded-xl px-4 py-2.5 text-sm text-[var(--text-primary)] outline-none transition-colors"
                  >
                    <option value="">Select status...</option>
                    <option value="Seeking Collaborators">Seeking Collaborators</option>
                    <option value="Open to Projects">Open to Projects</option>
                    <option value="Independent Research">Independent Research</option>
                    <option value="Mentoring">Mentoring</option>
                    <option value="In a Team">In a Team</option>
                  </select>
                </div>
              </>
            )}

            {activeTab === 'academic' && (
              <>
                <div className="p-4 bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-2xl">
                  <div className="flex justify-between items-start mb-4 gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-[var(--text-primary)] font-outfit">
                        Core Academic Record
                      </h3>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        Your registered institutional details
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsEditingAcademic(!isEditingAcademic)}
                      className="text-xs px-3 py-1.5 bg-primary/10 hover:bg-primary/15 text-primary rounded-lg transition-colors border border-primary/25 font-medium shrink-0"
                    >
                      {isEditingAcademic ? 'Cancel' : 'Edit Info'}
                    </button>
                  </div>

                  {isEditingAcademic ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                          Institution
                        </label>
                        <CustomSelect
                          value={regForm.institution}
                          onChange={(v) => setRegForm((p) => ({ ...p, institution: v }))}
                          options={institutionOptions as any}
                          placeholder="Select Institution"
                        />
                        {regForm.institution === 'unlisted' && (
                          <input
                            type="text"
                            placeholder="Enter custom institution"
                            onChange={(e) => setRegForm((p) => ({ ...p, institution: e.target.value }))}
                            className="w-full mt-2 bg-[var(--surface-1)] border border-[var(--border-subtle)] rounded-xl px-3.5 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-primary/50"
                          />
                        )}
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                          Major / Field
                        </label>
                        <CustomSelect
                          value={regForm.major}
                          onChange={(v) => setRegForm((p) => ({ ...p, major: v }))}
                          options={majorOptions as any}
                          placeholder="Select Major"
                        />
                        {regForm.major === 'unlisted' && (
                          <input
                            type="text"
                            placeholder="Enter custom major"
                            onChange={(e) => setRegForm((p) => ({ ...p, major: e.target.value }))}
                            className="w-full mt-2 bg-[var(--surface-1)] border border-[var(--border-subtle)] rounded-xl px-3.5 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-primary/50"
                          />
                        )}
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                          Session
                        </label>
                        <CustomSelect
                          value={regForm.session}
                          onChange={(v) => setRegForm((p) => ({ ...p, session: v }))}
                          options={sessionOptions as any}
                          placeholder="Select Session"
                        />
                        {regForm.session === 'unlisted' && (
                          <input
                            type="text"
                            placeholder="Enter custom session"
                            onChange={(e) => setRegForm((p) => ({ ...p, session: e.target.value }))}
                            className="w-full mt-2 bg-[var(--surface-1)] border border-[var(--border-subtle)] rounded-xl px-3.5 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-primary/50"
                          />
                        )}
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                          Academic Role
                        </label>
                        <CustomSelect
                          value={regForm.role}
                          onChange={(v) => setRegForm((p) => ({ ...p, role: v }))}
                          options={roleOptions as any}
                          placeholder="Select Role"
                        />
                        {regForm.role === 'unlisted' && (
                          <input
                            type="text"
                            placeholder="Enter custom role"
                            onChange={(e) => setRegForm((p) => ({ ...p, role: e.target.value }))}
                            className="w-full mt-2 bg-[var(--surface-1)] border border-[var(--border-subtle)] rounded-xl px-3.5 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-primary/50"
                          />
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      <div>
                        <span className="block text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1">
                          Institution
                        </span>
                        <span className="text-xs font-medium text-[var(--text-primary)]">
                          {regForm.institution || 'Not set'}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1">
                          Major
                        </span>
                        <span className="text-xs font-medium text-[var(--text-primary)]">
                          {regForm.major || 'Not set'}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1">
                          Session
                        </span>
                        <span className="text-xs font-medium text-[var(--text-primary)]">
                          {regForm.session || 'Not set'}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1">
                          Role
                        </span>
                        <span className="text-xs font-medium text-[var(--text-primary)]">
                          {regForm.role || 'Not set'}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                <TagInput
                  label="Education / Graduations"
                  tags={graduations}
                  placeholder="e.g. BSc Computer Science, MIT 2024"
                  onAdd={(v) => setGraduations((g) => [...g, v])}
                  onRemove={(v) => setGraduations((g) => g.filter((x) => x !== v))}
                />
                <TagInput
                  label="Skills & Technologies"
                  tags={skills}
                  placeholder="e.g. Python, Machine Learning, NLP"
                  onAdd={(v) => setSkills((s) => [...s, v])}
                  onRemove={(v) => setSkills((s) => s.filter((x) => x !== v))}
                />
                <TagInput
                  label="Research Interests"
                  tags={interests}
                  placeholder="e.g. AI Ethics, Quantum Computing"
                  onAdd={(v) => setInterests((i) => [...i, v])}
                  onRemove={(v) => setInterests((i) => i.filter((x) => x !== v))}
                />
              </>
            )}

            {activeTab === 'social' && (
              <>
                <div>
                  <label className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-2">
                    <Link className="w-3.5 h-3.5" /> Personal Website
                  </label>
                  <input
                    type="url"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    placeholder="https://yoursite.com"
                    className="w-full bg-[var(--surface-2)] border border-[var(--border-subtle)] focus:border-primary/50 rounded-xl px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-colors"
                  />
                </div>

                {(
                  [
                    { key: 'twitter', label: 'Twitter / X', icon: Twitter, placeholder: 'https://twitter.com/username', color: 'text-sky-500' },
                    { key: 'linkedin', label: 'LinkedIn', icon: Linkedin, placeholder: 'https://linkedin.com/in/username', color: 'text-primary' },
                    { key: 'github', label: 'GitHub', icon: Github, placeholder: 'https://github.com/username', color: 'text-[var(--text-primary)]' },
                    { key: 'researchgate', label: 'ResearchGate', icon: BookOpen, placeholder: 'https://researchgate.net/profile/name', color: 'text-teal-500' },
                  ] as const
                ).map((link) => (
                  <div key={link.key}>
                    <label className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-2">
                      <link.icon className={`w-3.5 h-3.5 ${link.color}`} /> {link.label}
                    </label>
                    <input
                      type="url"
                      value={socialLinks[link.key as keyof typeof socialLinks]}
                      onChange={(e) => setSocialLinks((s) => ({ ...s, [link.key]: e.target.value }))}
                      placeholder={link.placeholder}
                      className="w-full bg-[var(--surface-2)] border border-[var(--border-subtle)] focus:border-primary/50 rounded-xl px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-colors"
                    />
                  </div>
                ))}
              </>
            )}

            {status && (
              <div
                className={`p-3 rounded-xl text-xs font-medium border ${
                  status.type === 'success'
                    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25'
                    : 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/25'
                }`}
              >
                {status.msg}
              </div>
            )}

            <div className="pt-4 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={handleSave}
                disabled={isSaving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs sm:text-sm font-semibold transition-colors disabled:opacity-50"
              >
                {isSaving ? (
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                {isSaving ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </SettingsPageLayout>
  );
};
