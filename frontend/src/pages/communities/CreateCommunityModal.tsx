import { motion } from 'framer-motion';
import { Globe, Lock, Upload, Image as ImageIcon, School, CheckCircle2 } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { turso } from '../../utils/tursoClient';
import { uploadImageToImgbb } from '../../utils/imgbbUpload';
import { CustomSelect } from '../../components/CustomSelect';
import { SpringModal } from '../../components/libraries/transitions/SpringModal';

export const CreateCommunityModal = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState('Study Group');
  const [visibility, setVisibility] = useState('public');
  const [uniName, setUniName] = useState('');
  const [sessions, setSessions] = useState('');
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [customUniversities, setCustomUniversities] = useState<{ value: string; isCustom: boolean }[]>([]);
  const [customSessions, setCustomSessions] = useState<{ value: string; isCustom: boolean }[]>([]);

  const [isCustomUni, setIsCustomUni] = useState(false);
  const [isCustomSession, setIsCustomSession] = useState(false);

  const [abbreviation, setAbbreviation] = useState('');
  const [district, setDistrict] = useState('');
  const [country, setCountry] = useState('');
  const [isSavingUni, setIsSavingUni] = useState(false);
  const [isSavingSession, setIsSavingSession] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const fetchApprovedMetadata = async () => {
      try {
        const { data, error } = await turso.from('metadata_approved').select();
        if (!error && data) {
          setCustomUniversities(data.institutions || []);
          setCustomSessions(data.sessions || []);
        }
      } catch (err) {
        console.error('Error loading approved metadata:', err);
      }
    };
    if (isOpen) {
      fetchApprovedMetadata();
    }
  }, [isOpen]);

  const institutionOptions = customUniversities
    .map(item => {
      const uni = item.value;
      const hasLocation = uni.includes(' | Location: ');
      const labelName = hasLocation ? uni.split(' | Location: ')[0] : uni;
      const subtitleVal = hasLocation ? uni.split(' | Location: ')[1] : undefined;
      return {
        value: uni,
        label: labelName,
        subtitle: subtitleVal,
        isCustom: item.isCustom
      };
    })
    .sort((a, b) => a.label.localeCompare(b.label))
    .concat({ value: 'unlisted', label: "Can't find your institution? Add new", isAction: true } as any);

  const sessionOptions = [
    { value: '', label: 'Whole University (Optional)' },
    ...customSessions
      .map(item => ({
        value: item.value,
        label: item.value,
        isCustom: item.isCustom
      }))
      .sort((a, b) => a.label.localeCompare(b.label))
  ].concat({ value: 'unlisted', label: "Can't find your Session? Add custom", isAction: true } as any);

  const handleInstitutionSelect = (value: string) => {
    if (value === 'unlisted') {
      setIsCustomUni(true);
      setUniName('');
    } else {
      setIsCustomUni(false);
      setUniName(value);
    }
  };

  const handleSessionSelect = (value: string) => {
    if (value === 'unlisted') {
      setIsCustomSession(true);
      setSessions('');
    } else {
      setIsCustomSession(false);
      setSessions(value);
    }
  };

  const saveCustomInstitution = async () => {
    const uni = uniName.trim();
    const abbrev = abbreviation.trim();
    if (!uni) { toast.error('Institution name cannot be empty'); return; }
    if (!district.trim() || !country.trim() || !abbrev) { toast.error('Abbreviation, District, and Country are required'); return; }

    const finalVal = `${uni} (${abbrev.toUpperCase()}) | Location: ${district.trim()}, ${country.trim()}`;

    setIsSavingUni(true);
    try {
      const { error } = await turso.from('metadata_requests').insert([
        { requester_email: 'community-creator@unimind.edu', request_type: 'institution', action_type: 'add', old_value: null, new_value: finalVal, status: 'pending' }
      ]);
      if (error) { toast.error(error.message || 'Failed to save institution'); return; }
      setCustomUniversities(prev => [...prev, { value: finalVal, isCustom: true }]);
      setIsCustomUni(false);
      setUniName(finalVal);
      toast.success(`University "${uni}" saved under registry!`);
    } catch (e: any) {
      toast.error(e.message || 'An error occurred');
    } finally {
      setIsSavingUni(false);
    }
  };

  const saveCustomSession = async () => {
    const session = sessions.trim();
    if (!session) { toast.error('Session cannot be empty'); return; }
    const activeUni = uniName.trim();
    const finalVal = activeUni ? `${session} | University: ${activeUni}` : session;

    setIsSavingSession(true);
    try {
      const { error } = await turso.from('metadata_requests').insert([
        { requester_email: 'community-creator@unimind.edu', request_type: 'session', action_type: 'add', old_value: null, new_value: finalVal, status: 'pending' }
      ]);
      if (error) { toast.error(error.message || 'Failed to save Session'); return; }
      setCustomSessions(prev => [...prev, { value: session, isCustom: true }]);
      setIsCustomSession(false);
      setSessions(session);
      toast.success(`Session "${session}" saved!`);
    } catch (e: any) {
      toast.error(e.message || 'An error occurred');
    } finally {
      setIsSavingSession(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Image must be less than 5MB');
        return;
      }
      setLogoFile(file);
      setLogoPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Community name is required');
      return;
    }

    setIsSubmitting(true);
    const { data: userData } = await turso.auth.getUser();
    if (!userData.user) {
      toast.error('Please login first');
      setIsSubmitting(false);
      return;
    }

    let logo_url = null;
    if (logoFile) {
      toast.loading('Uploading logo...', { id: 'upload' });
      const uploadResult = await uploadImageToImgbb(logoFile, `${name}-logo`);
      if (uploadResult.success) {
        logo_url = uploadResult.url;
        toast.success('Logo uploaded!', { id: 'upload' });
      } else {
        toast.error(`Logo upload failed: ${uploadResult.error}`, { id: 'upload' });
      }
    }

    const { data: communityData, error: commError } = await turso.from('communities').insert({
      name,
      description,
      type,
      visibility,
      uni_name: uniName || null,
      sessions: sessions || null,
      logo_url,
      created_by: userData.user.id
    }).select().single();

    if (commError || !communityData) {
      toast.error('Failed to create community');
      setIsSubmitting(false);
      return;
    }

    const { error: memberError } = await turso.from('community_members').insert({
      community_id: communityData.id,
      user_id: userData.user.id,
      role: 'owner'
    });

    if (memberError) {
      console.error(memberError);
      toast.error('Community created but failed to assign owner role');
    } else {
      toast.success(`${name} created successfully!`);
      setTimeout(() => {
        window.location.reload();
      }, 500);
    }

    setIsSubmitting(false);
    onClose();
  };

  return (
    <SpringModal
      isOpen={isOpen}
      onClose={onClose}
      title="Create Community"
      subtitle="Launch a study group, research circle, or department hub"
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5 uppercase tracking-wide">
            Name
          </label>
          <input
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="e.g., AI Research Group"
            className="w-full h-10 bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl px-3.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-primary/50"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {isCustomUni ? (
            <>
              <div className="flex flex-col">
                <label className="text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5 uppercase tracking-wide">
                  University / Institution
                </label>
                <div className="relative rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] focus-within:border-primary/50 overflow-hidden">
                  <School className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-primary" />
                  <input
                    type="text"
                    value={uniName}
                    onChange={e => setUniName(e.target.value)}
                    placeholder="Institution Name"
                    className="w-full h-10 bg-transparent text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none pl-9 pr-3"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => { setIsCustomUni(false); setUniName(''); }}
                  className="text-[11px] text-primary hover:underline font-medium mt-1.5 self-start"
                >
                  ← Back to list
                </button>
              </div>

              <div className="flex flex-col">
                <label className="text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5 uppercase tracking-wide">
                  Required Fields
                </label>
                <div className="flex flex-col gap-2">
                  <input
                    type="text"
                    value={abbreviation}
                    onChange={e => setAbbreviation(e.target.value)}
                    placeholder="Abbrev (e.g. GAU)"
                    className="w-full h-10 bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none px-3 focus:border-primary/50"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={district}
                      onChange={e => setDistrict(e.target.value)}
                      placeholder="District"
                      className="w-1/2 h-10 bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none px-3 focus:border-primary/50"
                    />
                    <input
                      type="text"
                      value={country}
                      onChange={e => setCountry(e.target.value)}
                      placeholder="Country"
                      className="w-1/2 h-10 bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none px-3 focus:border-primary/50"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={saveCustomInstitution}
                  disabled={isSavingUni}
                  className="self-end mt-2 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-lg text-[11px] transition-colors disabled:opacity-60"
                >
                  {isSavingUni ? 'Saving…' : 'Save University'}
                </button>
              </div>
            </>
          ) : (
            <div className="flex flex-col">
              <label className="text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5 uppercase tracking-wide">
                University / Institution
              </label>
              <CustomSelect
                value={uniName}
                onChange={handleInstitutionSelect}
                options={institutionOptions}
                placeholder="Select Institution"
              />
            </div>
          )}

          <div className="flex flex-col">
            <label className="text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5 uppercase tracking-wide">
              Session / Batch
            </label>
            {!isCustomSession ? (
              <CustomSelect
                value={sessions}
                onChange={handleSessionSelect}
                options={sessionOptions}
                placeholder="Whole University (Optional)"
              />
            ) : (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="flex flex-col gap-2"
              >
                <div className="relative rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] focus-within:border-primary/50 overflow-hidden">
                  <CheckCircle2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-primary" />
                  <input
                    type="text"
                    value={sessions}
                    onChange={e => setSessions(e.target.value)}
                    placeholder="Enter Custom Session"
                    className="w-full h-10 bg-transparent text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none pl-9 pr-3"
                  />
                </div>
                <div className="flex justify-between items-center">
                  <button
                    type="button"
                    onClick={() => { setIsCustomSession(false); setSessions(''); }}
                    className="text-[11px] text-primary hover:underline font-medium"
                  >
                    ← Back to list
                  </button>
                  <button
                    type="button"
                    onClick={saveCustomSession}
                    disabled={isSavingSession}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-lg text-[11px] transition-colors disabled:opacity-60"
                  >
                    {isSavingSession ? 'Saving…' : 'Save Session'}
                  </button>
                </div>
              </motion.div>
            )}
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5 uppercase tracking-wide">
            Community Logo
          </label>
          <input
            type="file"
            accept="image/*"
            ref={fileInputRef}
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full h-20 border-2 border-dashed border-[var(--border-strong)] rounded-xl flex items-center justify-center cursor-pointer hover:border-primary/50 transition-colors relative overflow-hidden bg-[var(--surface-2)]/60"
          >
            {logoPreview ? (
              <>
                <img src={logoPreview} alt="Preview" className="w-full h-full object-cover opacity-50" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-xs font-medium text-white px-3 py-1.5 bg-black/60 rounded-lg flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5" /> Change Logo
                  </span>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center gap-1 text-[var(--text-muted)]">
                <ImageIcon className="w-5 h-5" />
                <span className="text-xs font-medium">Click to upload logo</span>
              </div>
            )}
          </button>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5 uppercase tracking-wide">
            Type
          </label>
          <select
            value={type}
            onChange={e => setType(e.target.value)}
            className="w-full h-10 bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl px-3 text-sm text-[var(--text-primary)] outline-none focus:border-primary/50"
          >
            <option value="Study Group">Study Group</option>
            <option value="Research Group">Research Group</option>
            <option value="Interest Group">Interest Group</option>
            <option value="Club">Club</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5 uppercase tracking-wide">
            Description
          </label>
          <textarea
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="What is this community about?"
            rows={2}
            className="w-full bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-primary/50 resize-none"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-2 uppercase tracking-wide">
            Visibility
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setVisibility('public')}
              className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border transition-colors ${
                visibility === 'public'
                  ? 'bg-primary/12 border-primary/40 text-primary'
                  : 'bg-[var(--surface-2)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:border-[var(--border-strong)]'
              }`}
            >
              <Globe className="w-4 h-4" />
              <span className="text-xs font-semibold">Public</span>
            </button>
            <button
              type="button"
              onClick={() => setVisibility('private')}
              className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border transition-colors ${
                visibility === 'private'
                  ? 'bg-primary/12 border-primary/40 text-primary'
                  : 'bg-[var(--surface-2)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:border-[var(--border-strong)]'
              }`}
            >
              <Lock className="w-4 h-4" />
              <span className="text-xs font-semibold">Private</span>
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full h-10 bg-primary hover:bg-primary/90 text-white font-semibold rounded-xl text-sm transition-colors flex items-center justify-center disabled:opacity-60"
        >
          {isSubmitting ? 'Creating...' : 'Create Community'}
        </button>
      </form>
    </SpringModal>
  );
};
