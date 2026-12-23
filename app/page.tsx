import { AskChannel } from '@/components/AskChannel';
import { channel, videos } from '@/lib/library';

export default function Page() {
  const shelf = videos.map(({ id, title, duration }) => ({ id, title, duration }));
  return <AskChannel channel={{ firstName: channel.firstName, handle: channel.handle, url: channel.url }} shelf={shelf} />;
}
